#!/usr/bin/env node
// Builds the GitHub Pages site: an index of every example and external deck folder, one flashcard page per example
// and per external folder, and the flashcard app.
//   node scripts/pages.mjs [OUT]    (default: _site at the repository root)
// OUT/index.html lists each examples/<name>/ folder in the order examples/README.md names them, with the title, first
// paragraph and link list of its README.md. OUT/cards/ is a copy of the app folder flashrepo/ with every deck. When the
// app has a deck whose subject is examples/<name>, OUT/<name>/ is a page that opens that deck alone, using the engine
// and deck file in OUT/cards/. Source links point at the repository on GitHub. Each external/<name>/ folder
// (scripts/external.mjs) becomes OUT/<name>/: a page with that folder's decks, using the engine in OUT/cards/, listed
// on the index after the examples.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { APP_DIR, deckIds, syncDeckScripts } from "../.claude/skills/flashrepo/app.mjs";
import { loadDeckFile, loadEngine } from "../.claude/skills/flashrepo/check.mjs";
import { indexPage } from "../.claude/skills/flashrepo/scaffold.mjs";
import { externalSites, siteDecks } from "./external.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const EXAMPLES = join(ROOT, "examples");
// Where the app goes inside the site.
const CARDS = "cards";

// The repository on GitHub and the branch the links point at: from the Actions environment, else package.json and main.
const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_REF_NAME } = process.env;
const REPO = GITHUB_SERVER_URL && GITHUB_REPOSITORY ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}` : `https://github.com/${JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).repository.replace(/^github:/, "")}`;
const REF = GITHUB_REF_NAME || "main";
const blob = path => `${REPO}/blob/${REF}/${path}`;
const tree = path => `${REPO}/tree/${REF}/${path}`;

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const esc = text => String(text).replace(/[&<>"]/g, ch => HTML_ESCAPES[ch]);

// Inline Markdown as HTML: code spans, [text](href) links resolved against `base`, and bare http(s) URLs.
const inline = (text, base) => {
  let html = "";
  let last = 0;
  for (const m of text.matchAll(/`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<)]*[^\s<).,;:])/g)) {
    html += esc(text.slice(last, m.index));
    if (m[1] !== undefined) html += `<code>${esc(m[1])}</code>`;
    else html += `<a href="${esc(new URL(m[3] ?? m[4], base).href)}">${m[2] === undefined ? esc(m[4]) : inline(m[2], base)}</a>`;
    last = m.index + m[0].length;
  }
  return html + esc(text.slice(last));
};

// The blank-line separated blocks of a Markdown text.
const blocks = text => text.split(/\n\s*\n/).map(block => block.trim()).filter(Boolean);
const isList = block => block.split("\n").every(line => line.startsWith("- "));
const isTable = block => block.startsWith("|");
const isHeading = block => block.startsWith("#");

// Title, first paragraph and first link list of an example's README.md, read from the part before its first `## `.
const readExample = name => {
  const file = join(EXAMPLES, name, "README.md");
  if (!existsSync(file)) throw new Error(`examples/${name}: no README.md`);
  const head = blocks(readFileSync(file, "utf8").split(/^## /m)[0]);
  const title = head.find(block => block.startsWith("# "))?.slice(2).trim();
  if (!title) throw new Error(`examples/${name}/README.md: no "# " title`);
  const summary = head.find(block => !isHeading(block) && !isList(block) && !isTable(block));
  const links = head.find(isList)?.split("\n").map(line => line.slice(2)) ?? [];
  return { name, title, summary, links };
};

// Each valid deck of the app, by its subject: { id, title, cards }.
const decksBySubject = () => {
  const engine = loadEngine();
  const app = join(ROOT, APP_DIR);
  const bySubject = new Map();
  for (const id of deckIds(app)) {
    const defs = loadDeckFile(join(app, "decks", `${id}.js`));
    if (defs.length !== 1 || engine.validate(defs[0]).length) throw new Error(`${APP_DIR}/decks/${id}.js is not a valid deck; run npm run check`);
    bySubject.set(defs[0].subject, { id, title: defs[0].title, cards: engine.cards(defs[0]).length });
  }
  return bySubject;
};

const page = ({ intro, examples, others }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#11151c">
    <title>flashrepo examples</title>
    <style>
      :root { color-scheme: dark; --bg: #11151c; --surface: #1a202b; --border: #363f4d; --text: #f3f6fa; --body: #cfd6e0; --muted: #98a2b0; --accent: #5b9dff; --accent-2: #93c5ff; }
      * { box-sizing: border-box; }
      body { margin: 0; background: var(--bg); color: var(--body); font: 400 17px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
      main { max-width: 880px; margin: 0 auto; padding: clamp(16px, 4vw, 40px); }
      h1, h2 { color: var(--text); line-height: 1.2; }
      h1 { margin: 0 0 12px; font-size: 2em; }
      h2 { margin: 0; font-size: 1.3em; overflow-wrap: anywhere; }
      a { color: var(--accent-2); }
      code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .9em; color: var(--accent-2); overflow-wrap: anywhere; }
      p { margin: 0; }
      .intro { display: grid; gap: 12px; margin-bottom: 28px; }
      .examples { list-style: none; margin: 0; padding: 0; display: grid; gap: 16px; }
      article { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: clamp(16px, 3vw, 24px); display: grid; gap: 10px; }
      article ul { margin: 0; padding-left: 20px; color: var(--muted); overflow-wrap: anywhere; }
      .deck { justify-self: start; display: inline-block; padding: 8px 16px; border-radius: 999px; background: var(--accent); color: var(--bg); font-weight: 600; text-decoration: none; }
      .no-deck { color: var(--muted); }
      .part { margin: 32px 0 16px; font-size: 1.5em; }
      footer { margin-top: 32px; color: var(--muted); font-size: .9em; }
    </style>
  </head>
  <body>
    <main>
      <h1>flashrepo examples</h1>
      <div class="intro">
${intro.map(html => `        <p>${html}</p>`).join("\n")}
        <p><a href="./${CARDS}/">All flashcard decks</a> · <a href="${esc(REPO)}">Source on GitHub</a></p>
      </div>
      <ul class="examples">
${examples.join("\n")}
      </ul>
${others.length ? `      <h2 class="part">Decks about other repositories</h2>
      <ul class="examples">
${others.join("\n")}
      </ul>
` : ""}      <footer>flashrepo is under the MIT license. The examples and their explanations keep the attribution and terms stated above.</footer>
    </main>
  </body>
</html>
`;

const card = ({ name, title, summary, links }, deck) => {
  const base = blob(`examples/${name}/`);
  const action = deck
    ? `<a class="deck" href="./${esc(name)}/">Flashcards: ${deck.cards} cards</a>`
    : `<p class="no-deck">No deck yet. Make one with <code>/flashrepo examples/${esc(name)}</code>.</p>`;
  return `        <li><article id="${esc(name)}">
          <h2><a href="${esc(tree(`examples/${name}`))}">${esc(title)}</a></h2>
${summary ? `          <p>${inline(summary, base)}</p>\n` : ""}${links.length ? `          <ul>${links.map(link => `<li>${inline(link, base)}</li>`).join("")}</ul>\n` : ""}          ${action}
        </article></li>`;
};

// An external folder on the index: its title linked to the source at the pinned commit, each deck's summary, and its page.
const otherCard = (site, defs, cards) => {
  const source = `${site.repository.replace(/\/$/, "")}/tree/${site.commit}`;
  return `        <li><article id="${esc(site.name)}">
          <h2><a href="${esc(source)}">${esc(site.title)}</a></h2>
${defs.map(def => `          <p>${inline(def.summary, `${source}/`)}</p>\n`).join("")}          <a class="deck" href="./${esc(site.name)}/">Flashcards: ${cards} cards</a>
        </article></li>`;
};

const out = resolve(process.argv[2] ?? join(ROOT, "_site"));
const index = readFileSync(join(EXAMPLES, "README.md"), "utf8");
const indexBlocks = blocks(index);
const firstTable = indexBlocks.findIndex(isTable);
const intro = indexBlocks.slice(0, firstTable === -1 ? undefined : firstTable).filter(block => !isHeading(block) && !isList(block)).map(block => inline(block, blob("examples/")));
// Folders in the order examples/README.md first links them; folders it does not name come last, by name.
const position = name => (index.includes(`(${name}/)`) ? index.indexOf(`(${name}/)`) : Infinity);
const names = readdirSync(EXAMPLES)
  .filter(name => statSync(join(EXAMPLES, name)).isDirectory())
  .sort((a, b) => position(a) - position(b) || a.localeCompare(b));
if (names.includes(CARDS)) throw new Error(`examples/${CARDS}: the site keeps the app at /${CARDS}/; rename the example`);
const sites = externalSites();
for (const { name } of sites) if (name === CARDS || names.includes(name)) throw new Error(`external/${name}: the site already uses /${name}/; rename the folder`);
const decks = decksBySubject();
const examples = names.map(readExample);
const engine = loadEngine();
const others = sites.map(site => {
  const { defs, errors } = siteDecks(site);
  if (errors.length) throw new Error(`external/${site.name} has an invalid deck; run npm run check:external`);
  return { site, defs, cards: defs.reduce((sum, def) => sum + engine.cards(def).length, 0) };
});

// The app's own page, reduced to one deck and pointed at the engine and deck files in /cards/.
const deckPage = deck => syncDeckScripts(indexPage(deck.title), [deck.id]).replaceAll('src="./', `src="../${CARDS}/`);

mkdirSync(out, { recursive: true });
rmSync(join(out, CARDS), { recursive: true, force: true });
cpSync(join(ROOT, APP_DIR), join(out, CARDS), { recursive: true });
let pages = 0;
for (const { name } of examples) {
  const deck = decks.get(`examples/${name}`);
  rmSync(join(out, name), { recursive: true, force: true });
  if (!deck) continue;
  mkdirSync(join(out, name));
  writeFileSync(join(out, name, "index.html"), deckPage(deck));
  pages++;
}
for (const { site } of others) {
  const dir = join(out, site.name);
  rmSync(dir, { recursive: true, force: true });
  cpSync(join(site.dir, "decks"), join(dir, "decks"), { recursive: true });
  writeFileSync(join(dir, "index.html"), syncDeckScripts(indexPage(site.title), site.ids).replace('src="./runtime.js"', `src="../${CARDS}/runtime.js"`));
}
writeFileSync(join(out, "index.html"), page({ intro, examples: examples.map(example => card(example, decks.get(`examples/${example.name}`))), others: others.map(({ site, defs, cards }) => otherCard(site, defs, cards)) }));
console.log(`flashrepo: site in ${out}: ${examples.length} examples, ${pages} with a flashcard page; ${others.length} external deck pages; all example decks in ${CARDS}/`);
