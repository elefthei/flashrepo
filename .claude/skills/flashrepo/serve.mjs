#!/usr/bin/env node
// Serves a flashrepo app over HTTP as a background service.
//   node <skill-dir>/serve.mjs [--dir DIR] [--host HOST] [--port PORT]    start; returns once the server answers
//   node <skill-dir>/serve.mjs --foreground [--dir DIR] [--host HOST] [--port PORT]    serve in this process
//   node <skill-dir>/serve.mjs --stop [--host HOST] [--port PORT]         stop the server on that port
// The app folder (default: flashrepo/ at the checkout root) is published at /flashrepo/ and nothing else is: no other
// folder of the checkout and no dotfiles. The default address is 0.0.0.0:4330, so phones and other machines on the
// network can open the cards; --host 127.0.0.1 keeps them on this machine. Files are read on every request, so a
// reload shows the latest deck.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, get } from "node:http";
import { networkInterfaces } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { cli, isEntry, resolveApp, UsageError } from "./app.mjs";

export const MOUNT = "/flashrepo/";
export const HOST = "0.0.0.0";
export const PORT = 4330;

const SELF = fileURLToPath(import.meta.url);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".ts": "text/plain; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8" };

/**
 * A request handler that publishes the folder `dir` at MOUNT. Callers on this machine also get X-Flashrepo-App,
 * X-Flashrepo-Host and X-Flashrepo-Pid headers (the folder, `host` and the process id): a later start or --stop
 * recognizes the server by them. Other machines never see those headers.
 * @param {string} dir
 * @param {string} [host]
 */
export const createApp =
  (dir, host = "") =>
  (req, res) => {
    const reply = (status, headers, body = "") => {
      res.writeHead(status, { "Cache-Control": "no-store", ...headers });
      res.end(req.method === "HEAD" ? undefined : body);
    };
    if (req.method !== "GET" && req.method !== "HEAD") return reply(405, { Allow: "GET, HEAD" }, "Method not allowed\n");
    let path;
    try {
      path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      return reply(400, {}, "Bad request\n");
    }
    if (path === "/" || path === MOUNT.slice(0, -1)) return reply(302, { Location: MOUNT });
    if (!path.startsWith(MOUNT)) return reply(404, {}, "Not found\n");
    const parts = path.slice(MOUNT.length).split("/");
    if (parts.at(-1) === "") parts[parts.length - 1] = "index.html";
    if (parts.some(part => part === "" || part.startsWith(".") || /[\\\0]/.test(part))) return reply(404, {}, "Not found\n");
    const file = join(dir, ...parts);
    if (!existsSync(file) || !statSync(file).isFile()) return reply(404, {}, "Not found\n");
    const sameMachine = req.socket.remoteAddress === req.socket.localAddress;
    const identity = sameMachine ? { "X-Flashrepo-App": encodeURIComponent(dir), "X-Flashrepo-Host": host, "X-Flashrepo-Pid": String(process.pid) } : {};
    reply(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream", ...identity }, readFileSync(file));
  };

// Who answers on a port, asked from this machine: { app, host, pid } for a flashrepo server, "other" for any other
// HTTP server, null when nothing answers.
const probe = (host, port) =>
  new Promise(resolve => {
    const target = host === "0.0.0.0" ? "127.0.0.1" : host === "::" ? "::1" : host;
    const req = get({ host: target, port, path: MOUNT, timeout: 1000, agent: false }, res => {
      res.resume();
      const app = res.headers["x-flashrepo-app"];
      resolve(typeof app === "string" ? { app: decodeURIComponent(app), host: String(res.headers["x-flashrepo-host"]), pid: Number(res.headers["x-flashrepo-pid"]) } : "other");
    });
    req.on("timeout", () => req.destroy());
    req.on("error", () => resolve(null));
  });

const pause = ms => new Promise(done => setTimeout(done, ms));

// The lines a start prints: the address, and for 0.0.0.0 the URLs that work in a browser.
const banner = (verb, { appPath, host, port, pid }) => {
  const lines = [`flashrepo: ${verb} ${appPath}/ at http://${host.includes(":") ? `[${host}]` : host}:${port}${MOUNT} (pid ${pid})`];
  if (host === HOST) {
    lines.push(`  this machine: http://localhost:${port}${MOUNT}`);
    for (const addresses of Object.values(networkInterfaces())) for (const a of addresses ?? []) if (a.family === "IPv4" && !a.internal) lines.push(`  your network: http://${a.address}:${port}${MOUNT}`);
  }
  return lines.join("\n");
};

const main = async () => {
  const { values: o } = parseArgs({
    options: { dir: { type: "string" }, host: { type: "string", default: HOST }, port: { type: "string", default: String(PORT) }, foreground: { type: "boolean", default: false }, stop: { type: "boolean", default: false } },
  });
  const { host } = o;
  const port = Number(o.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new UsageError("flashrepo: --port must be a number from 1 to 65535");

  if (o.stop) {
    const found = await probe(host, port);
    if (!found || found === "other" || !Number.isInteger(found.pid)) return console.log(`flashrepo: no flashrepo server on port ${port}`);
    process.kill(found.pid);
    for (let tries = 0; tries < 50 && (await probe(host, port)); tries++) await pause(100);
    return console.log(`flashrepo: stopped the server on port ${port} (pid ${found.pid})`);
  }

  const { root, dir, appPath, rel } = resolveApp(o.dir);
  if (!existsSync(join(dir, "index.html"))) throw new UsageError(`flashrepo: no app at ${appPath}/; run scaffold.mjs first`);
  const stop = `node ${rel(SELF)} --stop${host === HOST ? "" : ` --host ${host}`}${port === PORT ? "" : ` --port ${port}`}`;

  if (o.foreground) {
    const server = createServer(createApp(dir, host));
    server.on("error", error => {
      console.error(error.code === "EADDRINUSE" ? `flashrepo: port ${port} is in use; pass --port` : `flashrepo: ${error.message}`);
      process.exit(1);
    });
    server.listen(port, host, () => console.log(`${banner("serving", { appPath, host, port, pid: process.pid })}\nstop: ${stop}`));
    return;
  }

  const running = await probe(host, port);
  if (running === "other") throw new UsageError(`flashrepo: port ${port} is in use by another program; pass --port`);
  if (running) {
    if (running.app !== dir || running.host !== host) throw new UsageError(`flashrepo: port ${port} already serves ${running.app} on ${running.host}; stop it first: ${stop}`);
    return console.log(`${banner("already serving", { appPath, host, port, pid: running.pid })}\nstop: ${stop}`);
  }
  const child = spawn(process.execPath, [SELF, "--foreground", "--dir", dir, "--host", host, "--port", String(port)], { cwd: root, detached: true, stdio: "ignore" });
  let exited = false;
  child.on("exit", () => (exited = true));
  child.unref();
  for (let tries = 0; tries < 50 && !exited; tries++) {
    await pause(100);
    const up = await probe(host, port);
    if (up && up !== "other" && up.app === dir) return console.log(`${banner("serving", { appPath, host, port, pid: up.pid })}\nstop: ${stop}`);
  }
  throw new UsageError(`flashrepo: the server did not start on ${host}:${port}; if the port is in use, pass --port`);
};

if (isEntry(import.meta.url)) await cli(main);
