#!/usr/bin/env node
// Checks the decks of a flashrepo app in the current checkout.
//   node <skill-dir>/check.mjs [--dir DIR] [ID...]
// Every decks/<id>.js must register exactly one deck whose id is the file name and which passes the engine's
// validate(). Every entity and relation must cite an existing path and, for a file, an anchor found in that file.
// index.html must load every deck file (scaffold.mjs writes those tags). IDs limit the deck checks to those decks.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { runInNewContext } from "node:vm";
import { cli, deckIds, ENGINE_DIR, isEntry, resolveApp, syncDeckScripts, UsageError } from "./app.mjs";

const RUNTIME = join(ENGINE_DIR, "runtime.js");

// A sandbox that has run the engine. The engine touches the page only on DOMContentLoaded, so it needs no DOM here.
const engineSandbox = () => {
  const sandbox = {};
  sandbox.window = sandbox;
  runInNewContext(readFileSync(RUNTIME, "utf8"), sandbox, { filename: RUNTIME });
  return sandbox;
};

// The engine's API (window.FlashRepo).
export const loadEngine = () => engineSandbox().FlashRepo;

// The deck definitions a deck file registers, in a fresh engine.
export const loadDeckFile = file => {
  const sandbox = engineSandbox();
  runInNewContext(readFileSync(file, "utf8"), sandbox, { filename: file });
  return [...sandbox.FlashRepo.decks];
};

// Evidence of a valid deck against the checkout at `root`: every path exists, a file carries an anchor found in it,
// a directory carries none.
export const checkSources = (def, root) => {
  const problems = [];
  const texts = new Map();
  const check = (item, label) => {
    const at = `${def.id}: ${label}: `;
    const file = join(root, item.path);
    if (!existsSync(file)) return problems.push(`${at}${item.path} does not exist`);
    if (statSync(file).isDirectory()) {
      if (item.anchor !== undefined) problems.push(`${at}${item.path} is a directory, so it takes no anchor`);
      return;
    }
    if (item.anchor === undefined) return problems.push(`${at}${item.path} is a file, so it needs an anchor`);
    if (!texts.has(file)) texts.set(file, readFileSync(file, "utf8"));
    if (!texts.get(file).includes(item.anchor)) problems.push(`${at}anchor not found in ${item.path}: ${item.anchor}`);
  };
  def.entities.forEach((entity, i) => check(entity, `entities[${i}] (${entity.id})`));
  def.relations.forEach((relation, i) => check(relation, `relations[${i}]`));
  return problems;
};

// Every check of an app folder. `decks` counts the entities, relations and cards of each valid deck.
export const checkApp = (appDir, root, { ids = [], sources = true } = {}) => {
  const errors = [];
  const decks = [];
  const engine = loadEngine();
  const all = deckIds(appDir);
  for (const id of ids) if (!all.includes(id)) errors.push(`flashrepo: no deck file decks/${id}.js`);
  for (const id of ids.length ? all.filter(known => ids.includes(known)) : all) {
    const file = `decks/${id}.js`;
    let defs;
    try {
      defs = loadDeckFile(join(appDir, file));
    } catch (error) {
      errors.push(`${file}: ${error instanceof Error ? error.message : error}`);
      continue;
    }
    if (defs.length !== 1) {
      errors.push(`${file}: must register exactly one deck`);
      continue;
    }
    const [def] = defs;
    if (def?.id !== id) {
      errors.push(`${file}: registers deck "${def?.id}"; the file name must match the deck id`);
      continue;
    }
    const invalid = engine.validate(def);
    errors.push(...invalid);
    if (invalid.length) continue;
    if (sources) errors.push(...checkSources(def, root));
    decks.push({ id, entities: def.entities.length, relations: def.relations.length, cards: engine.cards(def).length });
  }
  const index = join(appDir, "index.html");
  if (!existsSync(index) || syncDeckScripts(readFileSync(index, "utf8"), all) !== readFileSync(index, "utf8")) errors.push("index.html: deck script tags are out of date; run scaffold.mjs");
  return { errors, decks };
};

const main = () => {
  const { values: o, positionals: ids } = parseArgs({ options: { dir: { type: "string" } }, allowPositionals: true });
  const { root, dir, appPath } = resolveApp(o.dir);
  if (!existsSync(join(dir, "index.html"))) throw new UsageError(`flashrepo: no app at ${appPath}/; run scaffold.mjs first`);
  const { errors, decks } = checkApp(dir, root, { ids });
  for (const deck of decks) console.log(`flashrepo: ${deck.id}: ${deck.entities} entities, ${deck.relations} relations, ${deck.cards} cards`);
  for (const error of errors) console.error(error);
  if (errors.length) throw new UsageError(`flashrepo: ${errors.length} problem(s)`);
  console.log("flashrepo: ok");
};

if (isEntry(import.meta.url)) await cli(main);
