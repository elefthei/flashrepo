#!/usr/bin/env node
// Decks about other repositories. Each external/<name>/ folder holds decks/<id>.js and a source.json naming the deck
// page's title, a public git repository and the commit the decks' evidence was read at. The site serves the folder's
// decks at /<name>/.
//   node scripts/external.mjs [NAME...]
// Fetches each named source (default: all) at its commit into .external/<name>/, then checks every deck of the folder:
// the engine's validate() and every cited path and anchor against that checkout.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { cli, DECK_ID, deckIds, isEntry, UsageError } from "../.claude/skills/flashrepo/app.mjs";
import { checkSources, loadDeckFile, loadEngine } from "../.claude/skills/flashrepo/check.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const EXTERNAL = join(ROOT, "external");
// Source checkouts, one per folder; ignored by git.
const CACHE = join(ROOT, ".external");
const COMMIT = /^[0-9a-f]{40}$/;

// Every external folder, by name: { name, dir, title, repository, commit, ids }.
export const externalSites = () => {
  if (!existsSync(EXTERNAL)) return [];
  return readdirSync(EXTERNAL)
    .filter(name => statSync(join(EXTERNAL, name)).isDirectory())
    .sort()
    .map(name => {
      const at = `external/${name}`;
      if (!DECK_ID.test(name)) throw new UsageError(`${at}: the folder name must be lower-case kebab-case`);
      const dir = join(EXTERNAL, name);
      const file = join(dir, "source.json");
      if (!existsSync(file)) throw new UsageError(`${at}: no source.json`);
      const { title, repository, commit } = JSON.parse(readFileSync(file, "utf8"));
      if (typeof title !== "string" || !title.trim()) throw new UsageError(`${at}/source.json: "title" must be text`);
      if (typeof repository !== "string" || !repository.startsWith("https://")) throw new UsageError(`${at}/source.json: "repository" must be an https URL`);
      if (typeof commit !== "string" || !COMMIT.test(commit)) throw new UsageError(`${at}/source.json: "commit" must be a full 40-character commit hash`);
      const ids = deckIds(dir);
      if (!ids.length) throw new UsageError(`${at}: no decks/*.js`);
      return { name, dir, title, repository, commit, ids };
    });
};

// The valid deck definitions of a folder, and the problems of the others.
export const siteDecks = site => {
  const engine = loadEngine();
  const defs = [];
  const errors = [];
  for (const id of site.ids) {
    const file = `external/${site.name}/decks/${id}.js`;
    let found;
    try {
      found = loadDeckFile(join(site.dir, "decks", `${id}.js`));
    } catch (error) {
      errors.push(`${file}: ${error instanceof Error ? error.message : error}`);
      continue;
    }
    if (found.length !== 1) {
      errors.push(`${file}: must register exactly one deck`);
      continue;
    }
    const [def] = found;
    if (def?.id !== id) {
      errors.push(`${file}: registers deck "${def?.id}"; the file name must match the deck id`);
      continue;
    }
    const invalid = engine.validate(def);
    errors.push(...invalid.map(problem => `${file}: ${problem}`));
    if (!invalid.length) defs.push(def);
  }
  return { defs, errors };
};

const git = (args, cwd) => spawnSync("git", args, { cwd, encoding: "utf8" });

// The source of a folder checked out at its commit in .external/<name>/; fetched only when that commit is not there.
const fetchSource = site => {
  const dir = join(CACHE, site.name);
  if (existsSync(join(dir, ".git")) && git(["rev-parse", "HEAD"], dir).stdout.trim() === site.commit) return dir;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const args of [["init", "-q"], ["fetch", "-q", "--depth", "1", site.repository, site.commit], ["checkout", "-q", "--detach", "FETCH_HEAD"]]) {
    const run = git(args, dir);
    if (run.status !== 0) throw new UsageError(`external/${site.name}: git ${args.join(" ")} failed:\n${run.stderr.trim()}`);
  }
  return dir;
};

const main = () => {
  const names = process.argv.slice(2);
  const sites = externalSites();
  for (const name of names) if (!sites.some(site => site.name === name)) throw new UsageError(`flashrepo: no folder external/${name}/`);
  const engine = loadEngine();
  const errors = [];
  for (const site of sites.filter(site => !names.length || names.includes(site.name))) {
    const root = fetchSource(site);
    const { defs, errors: invalid } = siteDecks(site);
    errors.push(...invalid);
    for (const def of defs) {
      const problems = checkSources(def, root).map(problem => `external/${site.name}: ${problem}`);
      errors.push(...problems);
      if (!problems.length) console.log(`flashrepo: external/${site.name}: ${def.id}: ${def.entities.length} entities, ${def.relations.length} relations, ${engine.cards(def).length} cards; evidence checked in ${site.repository} at ${site.commit.slice(0, 12)}`);
    }
  }
  for (const error of errors) console.error(error);
  if (errors.length) throw new UsageError(`flashrepo: ${errors.length} problem(s)`);
  console.log("flashrepo: external decks ok");
};

if (isEntry(import.meta.url)) await cli(main);
