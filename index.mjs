import { openStore, tools } from "./memory.mjs";

export const name = "dsh-deepbrain";
export const inject = ["tools"];

export function apply(ctx) {
  const store = openStore();
  ctx.on("dispose", () => store.close());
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
