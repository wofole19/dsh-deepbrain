import { guidance, preferences, snapshot, update } from "./preferences.mjs";
import { dashboard, platform, stopDashboard } from "./dashboard.mjs";
import { imageMemoryTool, openStore, tools } from "./memory.mjs";

export const name = "dsh-deepbrain";
export const inject = ["tools", "systemPrompt", "commands"];

const platforms = ["codex", "claude", "cursor"];
const imageTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);
const textOutput = {
  schema: {
    type: "object",
    properties: { text: { type: "string" } },
    required: ["text"],
    additionalProperties: false,
  },
  render: (_, value) => [{ type: "text", text: value.text }],
};

function reply(value) {
  return Response.json(
    { ok: true, value },
    { headers: { "cache-control": "no-store" } },
  );
}

function failure(code, message, status = 400) {
  return Response.json(
    { ok: false, error: { code, message } },
    { status, headers: { "cache-control": "no-store" } },
  );
}

async function jsonBody(request) {
  try {
    const value = await request.json();
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : null;
  } catch {
    return null;
  }
}

function fromSidebar(request) {
  return (
    request.headers.get("x-deepbrain") === "sidebar" &&
    request.headers.get("sec-fetch-site") !== "cross-site"
  );
}

function imageRefs(message) {
  if (!message || typeof message !== "object") return [];
  const content = Array.isArray(message.content) ? message.content : [];
  return content
    .filter((block) => block?.type === "image" && block.attachment)
    .map((block) => block.attachment);
}

async function recentUserImages(session) {
  const events = await session.readEvents();
  let turnStart = -1;
  for (let i = events.length - 1; i >= 0; i -= 1) {
    if (events[i]?.type === "turn/start") {
      turnStart = i;
      break;
    }
  }
  const current = [];
  for (let i = Math.max(0, turnStart + 1); i < events.length; i += 1) {
    const event = events[i];
    if (
      event?.type === "user/message" &&
      event.data?.source?.kind === "user"
    )
      current.push(...imageRefs(event.data));
  }
  if (current.length) return { refs: current, fromCurrentTurn: true };
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i];
    if (
      event?.type === "user/message" &&
      event.data?.source?.kind === "user"
    ) {
      const refs = imageRefs(event.data);
      if (refs.length) return { refs, fromCurrentTurn: false };
    }
  }
  return { refs: [], fromCurrentTurn: false };
}

async function rememberImages(ctx, store, args, exec) {
  const session = exec?.agent?.session;
  const attachments = ctx.get?.("attachments");
  if (
    typeof session?.readEvents !== "function" ||
    typeof attachments?.readImage !== "function"
  )
    return {
      text: JSON.stringify({
        status: "unavailable",
        message: "当前环境无法读取用户消息中的图片。",
      }),
    };
  let found;
  try {
    found = await recentUserImages(session);
  } catch {
    return {
      text: JSON.stringify({
        status: "failed",
        message: "无法读取当前会话的图片。",
      }),
    };
  }
  if (found.refs.length === 0)
    return {
      text: JSON.stringify({
        status: "no-images",
        message: "最近一条带图片的用户消息里没有图片，请让用户重新发送图片。",
      }),
    };
  const items = [];
  try {
    for (const ref of found.refs) {
      if (!imageTypes.has(ref?.mediaType)) continue;
      const stored = await attachments.readImage(ref, exec?.signal);
      if (!stored?.data) continue;
      const meta = stored.ref ?? ref;
      items.push({
        data: stored.data,
        mediaType: meta.mediaType ?? ref.mediaType,
        name: meta.name ?? ref.name,
        width: meta.width ?? ref.width,
        height: meta.height ?? ref.height,
      });
    }
  } catch {
    return {
      text: JSON.stringify({
        status: "failed",
        message: "读取图片失败，请让用户重新发送图片。",
      }),
    };
  }
  if (items.length === 0)
    return {
      text: JSON.stringify({
        status: "no-images",
        message: "当前消息中的图片格式不受支持，无法保存。",
      }),
    };
  const result = store.run("remember", args);
  if (result.status === "conflict")
    return { text: JSON.stringify({ ...result, imagesAdded: 0 }) };
  try {
    const attached = store.addImages(args.project, args.key, items);
    return {
      text: JSON.stringify({
        ...result,
        imagesAdded: attached.added,
        imagesTotal: attached.images.length,
        source: found.fromCurrentTurn ? "current-turn" : "recent-message",
      }),
    };
  } catch (error) {
    return {
      text: JSON.stringify({
        status: "image-error",
        rev: result.rev,
        message: "文字已保存，但图片保存失败：" + (error?.message ?? "未知错误"),
      }),
    };
  }
}

function webRoutes(ctx, store) {
  const connection = ctx.connection ?? ctx.get?.("connection");
  if (typeof connection?.fetch?.register !== "function") return;
  const register = (path, fetch) =>
    ctx.effect(
      () =>
        connection.fetch.register({
          path,
          methods: ["POST"],
          requestBody: "buffered",
          fetch,
        }),
      "deepbrain: " + path,
    );
  register("/api/deepbrain/library", async (request) => {
    if (!fromSidebar(request))
      return failure("deepbrain/forbidden", "invalid source", 403);
    try {
      return reply(store.manage(await jsonBody(request)));
    } catch {
      return failure("deepbrain/bad-request", "invalid memory request");
    }
  });
  register("/api/deepbrain/image", async (request) => {
    if (!fromSidebar(request))
      return failure("deepbrain/forbidden", "invalid source", 403);
    const body = await jsonBody(request);
    if (!Number.isSafeInteger(body?.id) || body.id < 1)
      return failure("deepbrain/bad-request", "invalid image id");
    const image = store.readImage(body.id);
    if (!image)
      return failure("deepbrain/not-found", "image not found", 404);
    return new Response(image.data, {
      status: 200,
      headers: {
        "content-type": image.mediaType,
        "cache-control": "no-store",
      },
    });
  });
  register("/api/deepbrain/state", async () => reply(preferences()));
  register("/api/deepbrain/toggle", async (request) => {
    const body = await jsonBody(request);
    if (typeof body?.key !== "string" || typeof body?.value !== "boolean")
      return failure("deepbrain/bad-request", "invalid preference");
    try {
      update(body.key, body.value);
      return reply(preferences());
    } catch {
      return failure("deepbrain/bad-request", "invalid preference");
    }
  });
  register("/api/deepbrain/platform", async (request) => {
    const body = await jsonBody(request);
    if (
      typeof body?.id !== "string" ||
      !platforms.includes(body.id) ||
      !["check", "connect"].includes(body?.op)
    )
      return failure("deepbrain/bad-request", "invalid platform request");
    try {
      return reply(await platform(body.id, body.op === "connect"));
    } catch {
      return failure(
        "deepbrain/platform-error",
        "platform operation failed",
        500,
      );
    }
  });
}

export function apply(ctx) {
  const store = openStore();
  ctx.on("dispose", () => {
    stopDashboard();
    store.close();
  });
  if (typeof ctx.inject === "function") {
    ctx.inject(["connection"], (injected) => webRoutes(injected, store));
  }
  if (ctx.systemPrompt) {
    ctx.effect(() =>
      ctx.systemPrompt.section({
        name: "deepbrain.policy",
        order: 216,
        text: () => guidance(),
        interpolate: false,
      }),
    );
    ctx.effect(() =>
      ctx.systemPrompt.context({
        name: "deepbrain.memory",
        order: 216,
        text: ({ agent }) => snapshot(store, agent),
      }),
    );
  }
  if (ctx.commands) {
    ctx.commands.register({
      definitionId: "dsh-deepbrain",
      name: "deepbrain",
      description: "打开本机记忆与平台连接设置",
      recordInput: false,
      async handler() {
        try {
          return {
            kind: "success",
            text:
              "仅限本机，链接 5 分钟有效，请勿转发。\n" + (await dashboard()),
          };
        } catch {
          return {
            kind: "error",
            text: "无法启动设置页，请检查本机回环网络。",
          };
        }
      },
    });
  }
  for (const tool of tools) {
    ctx.tools.register({
      name: "deepbrain_" + tool.name,
      description: tool.description,
      parameters: tool.inputSchema,
      output: textOutput,
      async execute(args) {
        return { text: JSON.stringify(store.run(tool.name, args)) };
      },
    });
  }
  ctx.tools.register({
    name: "deepbrain_" + imageMemoryTool.name,
    description: imageMemoryTool.description,
    parameters: imageMemoryTool.inputSchema,
    output: textOutput,
    async execute(args, exec) {
      return rememberImages(ctx, store, args, exec);
    },
  });
}
