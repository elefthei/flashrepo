import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createApp, HOST, MOUNT, PORT } from "../.claude/skills/flashrepo/serve.mjs";

const script = name => fileURLToPath(new URL(`../.claude/skills/flashrepo/${name}`, import.meta.url));
const temp = name => mkdtempSync(join(tmpdir(), `flashrepo-${name}-`));
// GIT_CEILING_DIRECTORIES stops git from finding a checkout above the temp folder, so the temp folder is the root.
const run = (tmp, name, ...args) => execFileSync("node", [script(name), ...args], { cwd: tmp, encoding: "utf8", stdio: "pipe", env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(tmp) } });
const fails = (call, pattern) => assert.throws(call, error => error.status === 1 && pattern.test(error.stderr));
const listen = server => new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
const close = server =>
  new Promise(resolve => {
    server.closeAllConnections();
    server.close(resolve);
  });
// A port nothing listens on: bind port 0, note the number, release it.
const freePort = async () => {
  const server = createServer();
  const port = await listen(server);
  await close(server);
  return port;
};
const get = (port, path, init = {}) => fetch(`http://127.0.0.1:${port}${path}`, { redirect: "manual", ...init });

test("the defaults are every interface, port 4330 and the /flashrepo/ mount", () => {
  assert.deepEqual([HOST, PORT, MOUNT], ["0.0.0.0", 4330, "/flashrepo/"]);
});

test("the server publishes the app folder at /flashrepo/ and nothing else", async () => {
  const tmp = temp("serve");
  const app = join(tmp, "app");
  mkdirSync(join(app, "decks"), { recursive: true });
  writeFileSync(join(app, "index.html"), "<title>Cards</title>");
  writeFileSync(join(app, "decks/a.js"), "// deck a\n");
  writeFileSync(join(app, ".secret"), "outside");
  writeFileSync(join(tmp, "outside.txt"), "outside");
  const server = createServer(createApp(app, "127.0.0.1"));
  const port = await listen(server);
  try {
    const page = await get(port, "/flashrepo/");
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-type"), /^text\/html/);
    assert.equal(page.headers.get("cache-control"), "no-store");
    assert.equal(decodeURIComponent(page.headers.get("x-flashrepo-app")), app);
    assert.equal(page.headers.get("x-flashrepo-host"), "127.0.0.1");
    assert.equal(page.headers.get("x-flashrepo-pid"), String(process.pid));
    assert.equal(await page.text(), "<title>Cards</title>");
    const deck = await get(port, "/flashrepo/decks/a.js");
    assert.equal(deck.status, 200);
    assert.match(deck.headers.get("content-type"), /^text\/javascript/);
    assert.equal(await deck.text(), "// deck a\n");
    for (const path of ["/", "/flashrepo"]) {
      const redirect = await get(port, path);
      assert.equal(redirect.status, 302, path);
      assert.equal(redirect.headers.get("location"), "/flashrepo/", path);
    }
    for (const path of ["/flashrepo/missing.js", "/flashrepo/decks/", "/flashrepo/.secret", "/flashrepo/%2e%2e%2foutside.txt", "/flashrepo/..%5Coutside.txt", "/outside.txt", "/flashrepo/%E0%A4%A"]) {
      const res = await get(port, path);
      assert.ok(res.status === 404 || res.status === 400, `${path}: ${res.status}`);
      assert.notEqual(await res.text(), "outside", path);
    }
    assert.equal((await get(port, "/flashrepo/", { method: "POST" })).status, 405);
    const head = await get(port, "/flashrepo/", { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), "");
  } finally {
    await close(server);
  }
});

test("serve.mjs starts one background server, reuses it and stops it", async () => {
  const tmp = temp("service");
  run(tmp, "scaffold.mjs", "--dir", "app");
  run(tmp, "scaffold.mjs", "--dir", "other");
  const port = String(await freePort());
  const address = ["--host", "127.0.0.1", "--port", port];
  try {
    const started = run(tmp, "serve.mjs", "--dir", "app", ...address);
    assert.match(started, new RegExp(`^flashrepo: serving app/ at http://127\\.0\\.0\\.1:${port}/flashrepo/ \\(pid \\d+\\)$`, "m"));
    assert.match(started, new RegExp(`^stop: node .*serve\\.mjs --stop --host 127\\.0\\.0\\.1 --port ${port}$`, "m"));
    const page = await get(port, "/flashrepo/");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /<script src="\.\/decks\/flashrepo\.js"><\/script>/);
    assert.match(run(tmp, "serve.mjs", "--dir", "app", ...address), /^flashrepo: already serving app\/ at /m);
    fails(() => run(tmp, "serve.mjs", "--dir", "other", ...address), /already serves .*app on 127\.0\.0\.1; stop it first: node .*serve\.mjs --stop/);
  } finally {
    assert.match(run(tmp, "serve.mjs", "--stop", ...address), /^flashrepo: (stopped the server|no flashrepo server) on port \d+/m);
  }
  await assert.rejects(get(port, "/flashrepo/"));
  assert.match(run(tmp, "serve.mjs", "--stop", ...address), /^flashrepo: no flashrepo server on port \d+$/m);
});

test("serve.mjs refuses a checkout without an app and a port out of range", () => {
  const tmp = temp("noapp");
  fails(() => run(tmp, "serve.mjs"), /no app at flashrepo\/; run scaffold\.mjs first/);
  fails(() => run(tmp, "serve.mjs", "--port", "0"), /--port must be a number from 1 to 65535/);
});
