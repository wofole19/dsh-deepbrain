import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { apply } from "./index.mjs";

test(
  "Harness and MCP share versioned, project-scoped memory",
  { timeout: 15000 },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), "deepbrain-"));
    const previous = process.env.DEEPBRAIN_HOME;
    process.env.DEEPBRAIN_HOME = dir;
    const tools = new Map();
    let dispose;
    apply({
      tools: { register: (def) => tools.set(def.name, def) },
      on: (event, fn) => {
        assert.equal(event, "dispose");
        dispose = fn;
      },
    });
    const child = spawn(
      process.execPath,
      [fileURLToPath(new URL("./server.mjs", import.meta.url))],
      { stdio: ["pipe", "pipe", "inherit"] },
    );
    t.after(async () => {
      dispose();
      if (previous === undefined) delete process.env.DEEPBRAIN_HOME;
      else process.env.DEEPBRAIN_HOME = previous;
      if (child.exitCode === null) {
        const done = once(child, "exit");
        child.stdin.end();
        await done;
      }
      rmSync(dir, { recursive: true, force: true });
    });
    const lines = createInterface({ input: child.stdout })[
      Symbol.asyncIterator
    ]();
    let id = 0;
    async function rpc(method, params) {
      child.stdin.write(
        JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }) + "\n",
      );
      const reply = JSON.parse((await lines.next()).value);
      assert.equal(reply.id, id);
      return reply.result;
    }
    const common = { project: dir, key: "构建" };
    async function native(name, args) {
      const tool = tools.get("deepbrain_" + name);
      const output = await tool.execute(args);
      return JSON.parse(tool.output.render(args, output)[0].text);
    }
    assert.equal(tools.size, 4);
    assert.equal(
      (await rpc("initialize", { protocolVersion: "2025-11-25" })).serverInfo
        .name,
      "deepbrain",
    );
    child.stdin.write(
      JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) +
        "\n",
    );
    assert.equal((await rpc("tools/list", {})).tools.length, 4);
    const { rev } = await native("remember", { ...common, value: "测试一" });
    const result = await rpc("tools/call", {
      name: "recall",
      arguments: { project: dir, query: "测试" },
    });
    assert.equal(JSON.parse(result.content[0].text)[0].value, "测试一");
    assert.deepEqual(await native("recall", { project: "@global" }), []);
    assert.equal(
      (await native("remember", { ...common, value: "测试一" })).status,
      "unchanged",
    );
    assert.equal(
      (await native("remember", { ...common, value: "测试二" })).status,
      "conflict",
    );
    const next = await native("remember", {
      ...common,
      value: "测试二",
      revision: rev,
    });
    assert.equal((await native("history", common)).length, 2);
    assert.equal(
      (await native("forget", { ...common, revision: rev })).status,
      "conflict",
    );
    assert.equal(
      (await native("forget", { ...common, revision: next.rev })).deleted,
      2,
    );
    await assert.rejects(native("recall", { project: "relative" }));
  },
);

test("Harness command, local API and bounded automatic recall", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "deepbrain-ui-"));
  const previous = process.env.DEEPBRAIN_HOME;
  process.env.DEEPBRAIN_HOME = dir;
  let command, section, context, dispose, remember;
  apply({
    tools: {
      register(tool) {
        if (tool.name === "deepbrain_remember") remember = tool;
      },
    },
    commands: {
      register(cmd) {
        command = cmd;
      },
    },
    systemPrompt: {
      section(s) {
        section = s;
      },
      context(c) {
        context = c;
      },
    },
    effect: (fn) => fn(),
    on: (_, fn) => {
      dispose = fn;
    },
  });
  t.after(() => {
    dispose();
    if (previous === undefined) delete process.env.DEEPBRAIN_HOME;
    else process.env.DEEPBRAIN_HOME = previous;
    rmSync(dir, { recursive: true, force: true });
  });
  assert.equal(command.name, "deepbrain");
  const url = new URL((await command.handler()).text.split("\n").at(-1));
  assert.equal(url.hostname, "127.0.0.1");
  const html = await (await fetch(url)).text();
  assert.match(html, /记忆与连接/);
  assert(!html.includes(url.hash.slice(1)));
  const post = (path, origin = url.origin) =>
    fetch(url.origin + path, {
      method: "POST",
      headers: { Origin: origin, Authorization: "Bearer " + url.hash.slice(1) },
    });
  assert.equal(
    (await fetch(url.origin + "/read", { method: "POST" })).status,
    403,
  );
  assert.equal(
    (await post("/toggle/save/true", "https://example.org")).status,
    403,
  );
  assert.equal((await post("/toggle/bad/true")).status, 400);
  assert.equal((await (await post("/read")).json()).save, false);
  const agent = { session: { header: { cwd: dir } } };
  await remember.execute({ project: dir, key: "构建", value: "pnpm" });
  await remember.execute({ project: "@global", key: "偏好", value: "中文" });
  const read = () => context.text({ agent });
  assert.match(read(), /pnpm/);
  assert.doesNotMatch(read(), /中文/);
  assert.equal(
    context.text({ agent: { session: { header: { cwd: tmpdir() } } } }),
    "",
  );
  assert.equal(context.text({}), "");
  for (const id of ["global", "save", "lessons"])
    assert.equal((await post("/toggle/" + id + "/true")).status, 200);
  assert.match(read(), /中文/);
  assert.match(section.text(), /deepbrain_remember/);
  assert.match(section.text(), /踩坑/);
  await post("/toggle/recall/false");
  assert.equal(read(), "");
});
