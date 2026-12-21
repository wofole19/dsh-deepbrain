import { guidance, snapshot } from "./preferences.mjs";
import { dashboard, stopDashboard } from "./dashboard.mjs";
import { openStore, tools } from "./memory.mjs";

export const name = "dsh-deepbrain";
export const inject = ["tools", "systemPrompt", "commands"];

export function apply(ctx) {
  const store = openStore();
  ctx.on("dispose", () => {
    stopDashboard();
    store.close();
  });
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
