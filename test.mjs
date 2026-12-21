import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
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
    assert.equal(tools.size, 5);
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

test("Web sidebar API validates preferences and platform requests", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "deepbrain-web-"));
  const previous = process.env.DEEPBRAIN_HOME;
  process.env.DEEPBRAIN_HOME = dir;
  const routes = new Map();
  let dispose;
  apply({
    tools: { register() {} },
    on: (_, fn) => {
      dispose = fn;
    },
    inject: (deps, callback) => {
      assert.deepEqual(deps, ["connection"]);
      callback({
        effect: (fn) => fn(),
        get: (name) =>
          name === "connection"
            ? {
                fetch: {
                  register(route) {
                    assert.equal(route.methods.join(","), "POST");
                    assert.equal(route.requestBody, "buffered");
                    routes.set(route.path, route);
                    return () => {};
                  },
                },
              }
            : undefined,
      });
    },
  });
  t.after(() => {
    dispose();
    if (previous === undefined) delete process.env.DEEPBRAIN_HOME;
    else process.env.DEEPBRAIN_HOME = previous;
    rmSync(dir, { recursive: true, force: true });
  });
  const call = async (path, body) => {
    const route = routes.get("/api/deepbrain/" + path);
    assert.ok(route);
    const response = await route.fetch(
      new Request("http://127.0.0.1/", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-deepbrain": "sidebar",
        },
        body: JSON.stringify(body),
      }),
    );
    return { status: response.status, body: await response.json() };
  };
  const lib = (op, params = {}) =>
    call("library", { op, project: dir, key: "topic", ...params });
  const db = (await import("./memory.mjs")).openStore();
  try {
    const first = db.run("remember", {
      project: dir,
      key: "topic",
      value: "alpha",
    });
    db.run("remember", { project: "@global", key: "topic", value: "secret" });
    for (let i = 0; i < 10; i++)
      db.run("remember", { project: dir, key: "note" + i, value: "test" });
    const project = (await lib("projects")).body.value.find(
      (p) => p !== "@global",
    );
    const request = (op, options) => lib(op, { project, ...options });
    assert.equal((await request("list")).body.value.more, true);
    assert.equal(
      (await request("list", { page: 1 })).body.value.rows.length,
      1,
    );
    assert.equal(
      (await request("list", { query: "secret" })).body.value.rows.length,
      0,
    );
    assert.equal((await request("delete")).status, 400);
    const second = (
      await request("edit", { revision: first.rev, value: "beta" })
    ).body.value;
    assert.equal(second.status, "saved");
    assert.equal(
      (await request("list", { query: "alpha" })).body.value.rows.length,
      0,
    );
    assert.equal(
      (await request("delete", { revision: first.rev })).body.value.status,
      "conflict",
    );
    assert.equal(
      (
        await request("restore", {
          revision: second.rev,
          source: first.rev,
          key: "note0",
        })
      ).status,
      400,
    );
    const restored = (
      await request("restore", { revision: second.rev, source: first.rev })
    ).body.value;
    assert.equal((await request("history")).body.value.rows[0].value, "alpha");
    assert.equal(
      (await request("delete", { revision: restored.rev })).body.value.deleted,
      3,
    );
    assert.equal((await request("history")).body.value.rows.length, 0);
  } finally {
    db.close();
  }
  assert.equal((await call("state", {})).body.value.save, false);
  const toggled = await call("toggle", { key: "save", value: true });
  assert.equal(toggled.status, 200);
  assert.equal(toggled.body.value.save, true);
  assert.equal((await call("toggle", { key: "bad", value: true })).status, 400);
  assert.equal(
    (await call("toggle", { key: "save", value: "yes" })).status,
    400,
  );
  assert.equal(
    (await call("platform", { id: "bad", op: "check" })).status,
    400,
  );
  assert.equal(
    (await call("platform", { id: "codex", op: "bad" })).status,
    400,
  );
  assert.equal(
    (await call("platform", { id: "cursor", op: "check" })).status,
    200,
  );
});

test("Harness image memory saves chat images, recalls paths, serves images and cleans up", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "deepbrain-images-"));
  const previous = process.env.DEEPBRAIN_HOME;
  process.env.DEEPBRAIN_HOME = dir;
  const tools = new Map();
  const routes = new Map();
  let dispose;
  const bytes = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ref = {
    attachmentId: "sha256:" + "a".repeat(64),
    mediaType: "image/png",
    bytes: bytes.length,
    width: 2,
    height: 2,
    name: "lesson.png",
  };
  const events = [
    { type: "turn/start", data: {} },
    {
      type: "user/message",
      data: {
        id: "m1",
        role: "user",
        content: [
          { type: "text", text: "记住这些课程图片" },
          { type: "image", attachment: ref },
        ],
        source: { kind: "user" },
      },
    },
  ];
  const attachments = {
    async readImage(attachment) {
      return { ref: attachment, data: bytes };
    },
  };
  apply({
    tools: {
      register(tool) {
        tools.set(tool.name, tool);
      },
    },
    on: (_, fn) => {
      dispose = fn;
    },
    effect: (fn) => fn(),
    get: (name) => (name === "attachments" ? attachments : undefined),
    inject: (deps, callback) => {
      assert.deepEqual(deps, ["connection"]);
      callback({
        effect: (fn) => fn(),
        get: (name) =>
          name === "connection"
            ? {
                fetch: {
                  register(route) {
                    routes.set(route.path, route);
                    return () => {};
                  },
                },
              }
            : undefined,
      });
    },
  });
  const { openStore } = await import("./memory.mjs");
  const store = openStore();
  t.after(() => {
    dispose();
    store.close();
    if (previous === undefined) delete process.env.DEEPBRAIN_HOME;
    else process.env.DEEPBRAIN_HOME = previous;
    rmSync(dir, { recursive: true, force: true });
  });
  const rememberImages = tools.get("deepbrain_remember_images");
  assert.ok(rememberImages);
  const saved = JSON.parse(
    (
      await rememberImages.execute(
        { project: dir, key: "课程/第一课", value: "图片要点" },
        {
          agent: { session: { readEvents: async () => events } },
          signal: new AbortController().signal,
        },
      )
    ).text,
  );
  assert.equal(saved.status, "saved");
  assert.equal(saved.imagesAdded, 1);
  assert.equal(saved.imagesTotal, 1);
  assert.equal(saved.source, "current-turn");
  const recalled = store.run("recall", { project: dir })[0];
  assert.equal(recalled.value, "图片要点");
  assert.equal(recalled.images.length, 1);
  assert.equal(recalled.images[0].name, "lesson.png");
  assert.equal(existsSync(recalled.images[0].path), true);
  const project = store.manage({ op: "projects" })[0];
  const listed = store.manage({ op: "list", project });
  assert.equal(listed.rows[0].images.length, 1);
  const route = routes.get("/api/deepbrain/image");
  assert.ok(route);
  const imageResponse = await route.fetch(
    new Request("http://127.0.0.1/", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-deepbrain": "sidebar",
      },
      body: JSON.stringify({ id: recalled.images[0].id }),
    }),
  );
  assert.equal(imageResponse.status, 200);
  assert.equal(imageResponse.headers.get("content-type"), "image/png");
  assert.deepEqual(new Uint8Array(await imageResponse.arrayBuffer()), bytes);
  const imagePath = recalled.images[0].path;
  const deleted = store.manage({
    op: "delete",
    project,
    key: "课程/第一课",
    revision: recalled.rev,
  });
  assert.equal(deleted.deleted, 1);
  assert.equal(existsSync(imagePath), false);
  assert.equal(store.readImage(recalled.images[0].id), undefined);
});
