import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import {
  readFileSync,
  existsSync,
  writeFileSync,
  copyFileSync,
  renameSync,
} from "node:fs";
import { join, delimiter, isAbsolute } from "node:path";
import { homedir } from "node:os";
import { preferences, update } from "./preferences.mjs";
const exec = promisify(execFile);
const serverPath = fileURLToPath(new URL("./server.mjs", import.meta.url));
const cursorPath = join(homedir(), ".cursor", "mcp.json");
const html = readFileSync(new URL("./settings.html", import.meta.url));
function executable(name) {
  const file = name + (process.platform === "win32" ? ".exe" : "");
  const dirs = (process.env.PATH || "").split(delimiter).filter(isAbsolute);
  if (process.platform === "win32")
    dirs.push(join(homedir(), "AppData", "Local", "Microsoft", "WindowsApps"));
  return dirs.map((dir) => join(dir, file)).find(existsSync);
}
async function invoke(bin, args) {
  return (
    await exec(bin, args, {
      windowsHide: true,
      cwd: homedir(),
      timeout: 8000,
      maxBuffer: 1024 * 1024,
    })
  ).stdout;
}
function cursorConfig() {
  const data = existsSync(cursorPath)
    ? JSON.parse(readFileSync(cursorPath, "utf8"))
    : {};
  if (!data || typeof data !== "object" || Array.isArray(data)) throw Error();
  data.mcpServers ??= {};
  if (typeof data.mcpServers !== "object" || Array.isArray(data.mcpServers))
    throw Error();
  return data;
}
export async function platform(id, connect = false) {
  const node = executable("node");
  if (!["codex", "claude", "cursor"].includes(id)) throw Error();
  if (id === "cursor") {
    if (!existsSync(join(homedir(), ".cursor"))) return "missing-dir";
    const config = cursorConfig();
    if (Object.hasOwn(config.mcpServers, "deepbrain")) return "configured";
    if (!node) return "no-node";
    if (!connect) return "unconfigured";
    config.mcpServers.deepbrain = { command: node, args: [serverPath] };
    const suffix = "." + randomBytes(8).toString("hex");
    if (existsSync(cursorPath))
      copyFileSync(cursorPath, cursorPath + suffix + ".bak");
    writeFileSync(cursorPath + suffix, JSON.stringify(config, null, 2), {
      flag: "wx",
      mode: 0o600,
    });
    renameSync(cursorPath + suffix, cursorPath);
    return "configured";
  }
  let bin = executable(id);
  if (!bin && id === "codex" && process.platform === "win32") {
    const shell = join(
      process.env.SystemRoot || "C:/Windows",
      "System32",
      "WindowsPowerShell",
      "v1.0",
      "powershell.exe",
    );
    try {
      const root = (
        await invoke(shell, [
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          "(Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1).InstallLocation",
        ])
      ).trim();
      if (root && isAbsolute(root)) {
        const candidate = join(root, "app", "resources", "codex.exe");
        if (existsSync(candidate)) bin = candidate;
      }
    } catch {}
  }
  if (!bin) return "no-cli";
  try {
    const output = await invoke(bin, [
      "mcp",
      "get",
      "deepbrain",
      ...(id === "codex" ? ["--json"] : []),
    ]);
    if (id === "codex" && !JSON.parse(output).enabled) return "disabled";
    return "configured";
  } catch (e) {
    if (
      !/no (?:such |matching )?(?:mcp )?server|not found|does not exist/i.test(
        (e.stderr || "") + (e.stdout || ""),
      )
    )
      return "check-failed";
  }
  if (!node) return "no-node";
  if (!connect) return "unconfigured";
  await invoke(bin, [
    "mcp",
    "add",
    ...(id === "claude" ? ["--scope", "user"] : []),
    "deepbrain",
    "--",
    node,
    serverPath,
  ]);
  return platform(id);
}
let current;
export async function dashboard() {
  if (current) stopDashboard();
  const key = randomBytes(32).toString("hex");
  let origin;
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",
    );
    if ("http://" + req.headers.host !== origin)
      return res.writeHead(403).end();
    if (req.method === "GET" && req.url === "/")
      return res
        .writeHead(200, { "Content-Type": "text/html;charset=utf-8" })
        .end(html);
    if (
      req.method !== "POST" ||
      req.headers.origin !== origin ||
      req.headers.authorization !== "Bearer " + key
    )
      return res.writeHead(403).end();
    try {
      const [, op, id, arg] = req.url.split("/");
      let data;
      if (op === "read") data = preferences();
      else if (op === "toggle" && ["true", "false"].includes(arg)) {
        update(id, arg === "true");
        data = preferences();
      } else if (op === "check" || op === "connect")
        data = await platform(id, op === "connect");
      else throw Error();
      res
        .writeHead(200, { "Content-Type": "application/json" })
        .end(JSON.stringify(data));
    } catch {
      res.writeHead(400).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  origin = "http://127.0.0.1:" + server.address().port;
  current = { server, url: origin + "/#" + key };
  const instance = current;
  setTimeout(() => {
    if (current === instance) stopDashboard();
  }, 300000).unref();
  server.unref();
  return current.url;
}
export function stopDashboard() {
  current?.server.close();
  current?.server.closeAllConnections();
  current = undefined;
}
