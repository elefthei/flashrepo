// Shared by scaffold.mjs, check.mjs and serve.mjs: where the app lives in a checkout, which files make it up, and
// how the command-line scripts report mistakes.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const SKILL_DIR = dirname(fileURLToPath(import.meta.url));
export const ENGINE_DIR = join(SKILL_DIR, "engine");
// The engine files every app folder gets a copy of.
export const ENGINE = ["runtime.js", "runtime.d.ts"];
// The default app folder, relative to the checkout root.
export const APP_DIR = "flashrepo";
export const DECK_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// A mistake in how a script was called or in the files it was pointed at: reported as one line, without a stack trace.
export class UsageError extends Error {}

// Runs a script's main function. A UsageError or a bad command-line option ends the process with its message and status 1.
export const cli = async main => {
  try {
    await main();
  } catch (error) {
    const badOption = typeof error?.code === "string" && error.code.startsWith("ERR_PARSE_ARGS");
    if (!(error instanceof UsageError) && !badOption) throw error;
    console.error(badOption ? `flashrepo: ${error.message}` : error.message);
    process.exit(1);
  }
};

// True when the module at `url` is the script Node was started with (symbolic links resolved).
export const isEntry = url => {
  const started = process.argv[1];
  return Boolean(started) && existsSync(started) && realpathSync(started) === realpathSync(fileURLToPath(url));
};

// The checkout to work in: the git top level of the working directory, or the working directory itself outside git.
export const repoRoot = () => {
  const git = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" });
  return (git.status === 0 && git.stdout.trim()) || process.cwd();
};

const slashes = path => path.split(sep).join("/");

/**
 * The app folder for one run: `dir` (the --dir option) or APP_DIR, resolved against the checkout root.
 * `appPath` is that folder relative to the root with `/` separators; `rel(path)` writes any path the same way.
 * @param {string} [dir]
 */
export const resolveApp = (dir = APP_DIR) => {
  const root = repoRoot();
  const abs = resolve(root, dir);
  const appPath = slashes(relative(root, abs));
  if (!appPath || appPath.startsWith("..") || isAbsolute(appPath)) throw new UsageError(`flashrepo: the app folder must be inside ${root} (got ${dir})`);
  return { root, dir: abs, appPath, rel: path => slashes(relative(root, path)) };
};

// Sorted ids of the deck files (decks/*.js) of an app folder.
export const deckIds = dir => {
  const decks = join(dir, "decks");
  if (!existsSync(decks)) return [];
  return readdirSync(decks)
    .filter(name => name.endsWith(".js"))
    .map(name => name.slice(0, -3))
    .sort();
};

// index.html with the lines between its deck markers replaced by one script tag per deck id; null when the markers are missing.
export const syncDeckScripts = (html, ids) => {
  const block = /<!-- @decks-begin -->[\s\S]*?<!-- @decks-end -->/;
  if (!block.test(html)) return null;
  const tags = ids.map(id => `    <script src="./decks/${id}.js"></script>\n`).join("");
  return html.replace(block, () => `<!-- @decks-begin -->\n${tags}    <!-- @decks-end -->`);
};
