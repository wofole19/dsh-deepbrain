import { guidance, preferences, snapshot, update } from "./preferences.mjs";
import { dashboard, platform, stopDashboard } from "./dashboard.mjs";
import { openStore, tools } from "./memory.mjs";

export const name = "dsh-deepbrain";
export const inject = ["tools", "systemPrompt", "commands"];

const platforms = ["codex", "claude", "cursor"];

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
    if (
      request.headers.get("x-deepbrain") !== "sidebar" ||
      request.headers.get("sec-fetch-site") === "cross-site"
    )
      return failure("deepbrain/forbidden", "invalid source", 403);
    try {
      return reply(store.manage(await jsonBody(request)));
    } catch {
      return failure("deepbrain/bad-request", "invalid memory request");
    }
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
      output: {
        schema: {
          type: "object",
          properties: { text: { type: "string" } },
          required: ["text"],
          additionalProperties: false,
        },
        render: (_, value) => [{ type: "text", text: value.text }],
      },
      async execute(args) {
        return { text: JSON.stringify(store.run(tool.name, args)) };
      },
    });
  }
}
