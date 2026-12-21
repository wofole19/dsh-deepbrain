import { guidance } from "./preferences.mjs";
import { createInterface } from "node:readline";
import { openStore, tools } from "./memory.mjs";
const { run, close } = openStore();
const send = (x) => console.log(JSON.stringify(x));
for await (const line of createInterface({ input: process.stdin })) {
  let id = null;
  try {
    const req = JSON.parse(line);
    if (req.id === undefined) continue;
    id = req.id;
    const { method, params } = req;
    let result;
    if (method === "initialize")
      result = {
        protocolVersion: [
          "2025-11-25",
          "2025-06-18",
          "2025-03-26",
          "2024-11-05",
        ].includes(params.protocolVersion)
          ? params.protocolVersion
          : "2025-11-25",
        capabilities: { tools: {} },
        serverInfo: { name: "deepbrain", version: "0.3.0" },
        instructions: guidance(true),
      };
    else if (method === "ping") result = {};
    else if (method === "tools/list") result = { tools };
    else if (method === "tools/call") {
      try {
        result = {
          content: [
            {
              type: "text",
              text: JSON.stringify(run(params.name, params.arguments)),
            },
          ],
        };
      } catch (e) {
        result = {
          isError: true,
          content: [{ type: "text", text: e.message }],
        };
      }
    } else {
      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: "Method not found" },
      });
      continue;
    }
    send({ jsonrpc: "2.0", id, result });
  } catch {
    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32600, message: "Invalid request" },
    });
  }
}
close();
