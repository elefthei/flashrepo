#!/usr/bin/env node
// Creates or refreshes a flashrepo app in the current checkout.
//   node <skill-dir>/scaffold.mjs [--dir DIR] [--title TEXT] [--deck ID] [--deck-title TEXT] [--subject TEXT]
// The app is a static folder (default: flashrepo/ at the checkout root) with index.html, the engine and one file per
// deck in decks/. Every run copies the engine from this skill, so the skill's version decides the engine's version.
// Everything else is created only when missing and never overwritten: --deck ID adds an empty decks/ID.js to fill in,
// and an app without any deck gets the starter deck, a deck about flashrepo itself. The deck <script> tags of
// index.html are rewritten on every run to match decks/*.js.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { cli, DECK_ID, deckIds, ENGINE, ENGINE_DIR, isEntry, resolveApp, SKILL_DIR, syncDeckScripts, UsageError } from "./app.mjs";

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapeHtml = text => String(text).replace(/[&<>"]/g, ch => HTML_ESCAPES[ch]);

// The page: the engine, then one script per deck between the two markers (syncDeckScripts fills them in).
export const indexPage = title => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#11151c">
    <title>${escapeHtml(title)}</title>
  </head>
  <body>
    <noscript>These flashcards need JavaScript.</noscript>
    <script src="./runtime.js"></script>
    <!-- @decks-begin -->
    <!-- @decks-end -->
  </body>
</html>
`;

// A deck to fill in. It is invalid on purpose (no summary, no entities), so check.mjs reports it until it is written.
export const deckStub = (id, title, subject) => `// Flashcard deck for flashrepo (runtime.js). Format: deck-format.md in the flashrepo skill.
FlashRepo.deck({
  id: ${JSON.stringify(String(id))},
  title: ${JSON.stringify(String(title))},
  subject: ${JSON.stringify(String(subject))},
  summary: "",
  entities: [],
  relations: [],
});
`;

// The starter deck, with its evidence paths pointed at the app folder.
export const starterDeck = appPath => readFileSync(join(SKILL_DIR, "starter", "deck.js"), "utf8").replaceAll("%APP%", appPath);

const main = () => {
  const { values: o } = parseArgs({
    options: { dir: { type: "string" }, title: { type: "string" }, deck: { type: "string" }, "deck-title": { type: "string" }, subject: { type: "string" } },
  });
  if (o.deck !== undefined && (o.deck.length > 48 || !DECK_ID.test(o.deck))) throw new UsageError("flashrepo: --deck must be lower-case kebab-case, at most 48 characters");
  const { dir, appPath, rel } = resolveApp(o.dir);

  mkdirSync(dir, { recursive: true });
  for (const file of ENGINE) copyFileSync(join(ENGINE_DIR, file), join(dir, file));

  const created = [];
  const create = (file, text) => {
    if (existsSync(file)) return;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    created.push(rel(file));
  };
  if (o.deck) create(join(dir, "decks", `${o.deck}.js`), deckStub(o.deck, o["deck-title"] || o.deck, o.subject || o.deck));
  else if (deckIds(dir).length === 0) create(join(dir, "decks", "flashrepo.js"), starterDeck(appPath));
  const index = join(dir, "index.html");
  create(index, indexPage(o.title || "Codebase flashcards"));

  const ids = deckIds(dir);
  const html = readFileSync(index, "utf8");
  const synced = syncDeckScripts(html, ids);
  if (synced === null) throw new UsageError(`flashrepo: ${rel(index)} has no @decks-begin/@decks-end markers; put them back around the deck script tags`);
  if (synced !== html) writeFileSync(index, synced);

  console.log(`flashrepo: app ${appPath}/ uses the engine from ${rel(ENGINE_DIR)}; new: ${created.join(", ") || "none"}; decks: ${ids.join(", ")}`);
  console.log(`serve: node ${rel(join(SKILL_DIR, "serve.mjs"))}${o.dir ? ` --dir ${o.dir}` : ""}`);
};

if (isEntry(import.meta.url)) await cli(main);
