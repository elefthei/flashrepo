import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { syncDeckScripts } from "../.claude/skills/flashrepo/app.mjs";
import { checkApp, checkSources, loadDeckFile } from "../.claude/skills/flashrepo/check.mjs";
import { indexPage } from "../.claude/skills/flashrepo/scaffold.mjs";

const script = name => fileURLToPath(new URL(`../.claude/skills/flashrepo/${name}`, import.meta.url));
const temp = name => mkdtempSync(join(tmpdir(), `flashrepo-${name}-`));
// GIT_CEILING_DIRECTORIES stops git from finding a checkout above the temp folder, so the temp folder is the root.
const run = (tmp, name, ...args) => execFileSync("node", [script(name), ...args], { cwd: tmp, encoding: "utf8", stdio: "pipe", env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(tmp) } });
const fails = (call, pattern) => assert.throws(call, error => error.status === 1 && pattern.test(error.stderr));

const deckFile = defs => `${defs.map(def => `FlashRepo.deck(${JSON.stringify(def)});`).join("\n")}\n`;
const minimal = id => ({
  id,
  title: "T",
  subject: "src",
  summary: "S.",
  entities: [
    { id: "a", kind: "module", name: "A", text: "A.", path: "src" },
    { id: "b", kind: "file", name: "B", text: "B.", path: "src/b.txt", anchor: "line two" },
  ],
  relations: [{ from: "a", verb: "has-a", to: "b", text: "A has B.", path: "src/b.txt", anchor: "line one" }],
});
// An app in tmp/app with the given deck files and an index.html that loads them.
const app = (tmp, files) => {
  const dir = join(tmp, "app");
  mkdirSync(join(dir, "decks"), { recursive: true });
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, "decks", name), text);
  const ids = Object.keys(files)
    .map(name => name.slice(0, -3))
    .sort();
  writeFileSync(join(dir, "index.html"), syncDeckScripts(indexPage("T"), ids));
  return dir;
};

test("checkSources reports missing paths, anchors that do not fit and anchors not found", () => {
  const tmp = temp("sources");
  mkdirSync(join(tmp, "src"));
  writeFileSync(join(tmp, "src/b.txt"), "line one\nline two\n");
  assert.deepEqual(checkSources(minimal("d"), tmp), []);
  const broken = minimal("d");
  broken.entities[0].path = "missing";
  delete broken.entities[1].anchor;
  broken.relations[0].path = "src";
  assert.deepEqual(checkSources(broken, tmp), ["d: entities[0] (a): missing does not exist", "d: entities[1] (b): src/b.txt is a file, so it needs an anchor", "d: relations[0]: src is a directory, so it takes no anchor"]);
  const absent = minimal("d");
  absent.relations[0].anchor = "line three";
  assert.deepEqual(checkSources(absent, tmp), ["d: relations[0]: anchor not found in src/b.txt: line three"]);
});

test("a deck file must register exactly one deck, named like the file", () => {
  const tmp = temp("files");
  const dir = app(tmp, { "two.js": deckFile([minimal("two"), minimal("two")]), "a.js": deckFile([minimal("b")]), "broken.js": "FlashRepo.deck(" });
  assert.equal(loadDeckFile(join(dir, "decks/two.js")).length, 2);
  const { errors, decks } = checkApp(dir, tmp, { sources: false });
  assert.ok(errors.includes("decks/two.js: must register exactly one deck"));
  assert.ok(errors.includes('decks/a.js: registers deck "b"; the file name must match the deck id'));
  assert.ok(errors.some(e => e.startsWith("decks/broken.js: ")));
  assert.deepEqual(decks, []);
});

test("index.html must load every deck file", () => {
  const tmp = temp("index");
  const dir = app(tmp, { "a.js": deckFile([minimal("a")]) });
  assert.deepEqual(checkApp(dir, tmp, { sources: false }), { errors: [], decks: [{ id: "a", entities: 2, relations: 1, cards: 3 }] });
  writeFileSync(join(dir, "decks/c.js"), deckFile([minimal("c")]));
  assert.ok(checkApp(dir, tmp, { sources: false }).errors.includes("index.html: deck script tags are out of date; run scaffold.mjs"));
});

test("check.mjs passes the starter app and fails a deck with an unknown kind", () => {
  const tmp = temp("cli");
  fails(() => run(tmp, "check.mjs"), /no app at flashrepo\/; run scaffold\.mjs first/);
  run(tmp, "scaffold.mjs");
  const out = run(tmp, "check.mjs");
  assert.match(out, /^flashrepo: flashrepo: 10 entities, 12 relations, 20 cards$/m);
  assert.match(out, /^flashrepo: ok$/m);
  assert.match(run(tmp, "check.mjs", "flashrepo"), /^flashrepo: ok$/m);
  fails(() => run(tmp, "check.mjs", "nope"), /^flashrepo: no deck file decks\/nope\.js$/m);
  const file = join(tmp, "flashrepo/decks/flashrepo.js");
  const original = readFileSync(file, "utf8");
  const edited = original.replace("  entities: [\n", '  entities: [\n    { id: "extra", kind: "thing", name: "Extra", text: "Extra.", path: "flashrepo" },\n');
  assert.notEqual(edited, original);
  writeFileSync(file, edited);
  fails(() => run(tmp, "check.mjs"), /unknown kind "thing"[\s\S]*^flashrepo: 1 problem\(s\)$/m);
});
