import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { APP_DIR, ENGINE, ENGINE_DIR } from "../.claude/skills/flashrepo/app.mjs";
import { checkApp } from "../.claude/skills/flashrepo/check.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const SCAFFOLD = fileURLToPath(new URL("../.claude/skills/flashrepo/scaffold.mjs", import.meta.url));
const temp = name => mkdtempSync(join(tmpdir(), `flashrepo-${name}-`));
// GIT_CEILING_DIRECTORIES stops git from finding a checkout above the temp folder, so the temp folder is the root.
const scaffold = (tmp, ...args) => execFileSync("node", [SCAFFOLD, ...args], { cwd: tmp, encoding: "utf8", stdio: "pipe", env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(tmp) } });
const fails = (run, pattern) => assert.throws(run, error => error.status === 1 && pattern.test(error.stderr));

test("scaffold writes the starter app, keeps existing files and adds deck stubs", () => {
  const tmp = temp("scaffold");
  const app = join(tmp, APP_DIR);
  const first = scaffold(tmp, "--title", "My <cards>");
  assert.match(first, /new: flashrepo\/decks\/flashrepo\.js, flashrepo\/index\.html; decks: flashrepo$/m);
  assert.match(first, /^serve: node .*serve\.mjs$/m);
  for (const file of ENGINE) assert.ok(readFileSync(join(app, file)).equals(readFileSync(join(ENGINE_DIR, file))), file);
  const index = readFileSync(join(app, "index.html"), "utf8");
  assert.match(index, /<title>My &lt;cards&gt;<\/title>/);
  assert.match(index, /<script src="\.\/decks\/flashrepo\.js"><\/script>/);
  assert.deepEqual(checkApp(app, tmp).errors, []);

  writeFileSync(join(app, "decks/flashrepo.js"), "// my deck\n");
  assert.match(scaffold(tmp), /new: none; decks: flashrepo$/m);
  assert.equal(readFileSync(join(app, "decks/flashrepo.js"), "utf8"), "// my deck\n");

  scaffold(tmp, "--deck", "demo", "--deck-title", "Demo", "--subject", "src/demo");
  assert.match(readFileSync(join(app, "decks/demo.js"), "utf8"), /id: "demo",\n  title: "Demo",\n  subject: "src\/demo",/);
  assert.match(readFileSync(join(app, "index.html"), "utf8"), /decks\/demo\.js"><\/script>\n\s*<script src="\.\/decks\/flashrepo\.js"/);
  assert.ok(checkApp(app, tmp, { ids: ["demo"] }).errors.some(e => e.includes("demo: summary must be a non-empty string")));
});

test("scaffold honours --dir and rejects a folder outside the checkout", () => {
  const tmp = temp("dir");
  const out = scaffold(tmp, "--dir", "site/cards");
  assert.match(out, /new: site\/cards\/decks\/flashrepo\.js, site\/cards\/index\.html/);
  assert.match(out, /^serve: node .*serve\.mjs --dir site\/cards$/m);
  assert.deepEqual(checkApp(join(tmp, "site/cards"), tmp).errors, []);
  fails(() => scaffold(tmp, "--dir", "../outside"), /the app folder must be inside/);
});

test("scaffold validates its options and adds no starter next to a new deck", () => {
  const tmp = temp("deck");
  fails(() => scaffold(tmp, "--deck", "Bad_ID"), /--deck must be lower-case kebab-case/);
  fails(() => scaffold(tmp, "--nope"), /^flashrepo: /);
  scaffold(tmp, "--deck", "demo");
  assert.deepEqual(readdirSync(join(tmp, APP_DIR, "decks")), ["demo.js"]);
});

test("scaffold refuses an index.html without deck markers", () => {
  const tmp = temp("markers");
  scaffold(tmp);
  writeFileSync(join(tmp, APP_DIR, "index.html"), "<!doctype html>\n");
  fails(() => scaffold(tmp), /no @decks-begin\/@decks-end markers/);
});

// The app in this repository is a copy made by scaffold.mjs; the engine in the skill folder is the original.
test("this repository's app holds the same engine as the skill", () => {
  for (const file of ENGINE) assert.ok(readFileSync(join(ROOT, APP_DIR, file)).equals(readFileSync(join(ENGINE_DIR, file))), `${APP_DIR}/${file} differs from the skill's engine; rerun scaffold.mjs`);
});

test("this repository's decks pass every check, evidence included", () => {
  assert.deepEqual(checkApp(join(ROOT, APP_DIR), ROOT).errors, []);
});
