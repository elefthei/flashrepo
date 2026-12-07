---
name: flashrepo
description: Turn one part of a codebase, given as the argument (a path, package or topic), into an interactive flashcard deck of its entities and the relations between them, check every card against the source, and serve the deck at http://0.0.0.0:4330/flashrepo/ for desktop and mobile.
argument-hint: "CODEBASE-PART (path, package or topic)"
---

# flashrepo

flashrepo turns one part of a codebase into flashcards: one card per entity (a noun of the code), then one card for each verb that links that entity to others. Decks live in a static app folder with no dependencies, and a small server publishes that folder at `/flashrepo/`.

`<skill-dir>` is the folder that holds this file. Run every command from the root of the checkout the deck is about.

## Argument

The argument names what to learn: a directory, file, package, module or topic. No argument: ask which part; never pick one. The deck id is the subject's last meaningful name in lower-case kebab-case (`examples/chip-exchange` gives `chip-exchange`). When `decks/<id>.js` already exists, update it; never add a second deck for the same subject.

## App folder

The app is the folder `flashrepo/` at the checkout root: `index.html`, `runtime.js`, `runtime.d.ts` and one `decks/<id>.js` per deck. `scaffold.mjs` creates it. To keep it somewhere else, pass the same `--dir DIR` to all three scripts.

## Model

| Kind | What it is |
| --- | --- |
| `module` | package, library or component |
| `object` | thing with identity and state at run time |
| `struct` | record shape, type or schema |
| `enum` | closed set of values |
| `error` | error code or failure the code raises |
| `invariant` | rule that must always hold |
| `constant` | fixed limit or value |
| `directory`, `file` | path the code lives in, reads or writes |
| `concept` | idea the code or its docs name |

| Verb | Card reads | Meaning |
| --- | --- | --- |
| `has-a` | has a | holds one of |
| `has-many` | has many | contains many of |
| `is-like` | is like | honest analogy |
| `implements` | implements | provides the behaviour of |
| `extends` | extends | builds on, adds to |
| `indexed-by` | is indexed by | looked up by |
| `part-of` | is part of | contained in |
| `requires` | requires | precondition or limit |
| `guarantees` | guarantees | postcondition or resulting error |
| `has-type` | has type | value or schema of |

Field limits, evidence and card order: `deck-format.md`.

## Procedure

1. Scope: resolve the argument to files. Read READMEs and written explanations first, then types, then behaviour. Read large files by range.
2. Inventory the entities, then the relations, as `inventory.md` describes.
3. Run `node <skill-dir>/scaffold.mjs --deck <id> --deck-title "<title>" --subject <argument>`. It creates the app when it is missing, refreshes the engine and adds an empty `decks/<id>.js` when the deck is new.
4. Write `decks/<id>.js` as `deck-format.md` and `card-rules.md` describe.
5. Run `node <skill-dir>/check.mjs <id>`. Fix what it reports and rerun until it prints `flashrepo: ok`.
6. Run `node <skill-dir>/serve.mjs`. It starts the server in the background and returns once the server answers. A server that already serves this app is reused.
7. Verify the page (Verify).
8. Report to the user: the URLs that `serve.mjs` printed, with `#<id>` appended; the entity, relation and card counts that `check.mjs` printed; and the stop command that `serve.mjs` printed.

## Rules (mandatory)

- Every entity and relation cites a `path` and, for a file, an `anchor` that you read in this session, never from memory. Leave out a fact you cannot cite.
- No secrets, credentials or personal data on cards. Keep the attribution that a source asks for.
- Never edit `runtime.js`, `runtime.d.ts` or the deck script tags of `index.html` in the app folder: `scaffold.mjs` writes them.
- Step 6 is part of the task: the work is not finished until the server answers.

## Service

`serve.mjs` publishes the app folder, and only that folder, at `/flashrepo/`. It listens on `0.0.0.0:4330` unless told otherwise.

| Command | Effect |
| --- | --- |
| `node <skill-dir>/serve.mjs` | Start in the background. Prints the address, `http://localhost:4330/flashrepo/` and one URL for each network address of this machine. |
| `node <skill-dir>/serve.mjs --stop` | Stop it. |
| `node <skill-dir>/serve.mjs --foreground` | Serve in the calling process, for a harness that supervises long-running commands. |
| `--host HOST`, `--port PORT` | Listen elsewhere. Pass the same values to `--stop`. |

`0.0.0.0` means every network interface: anyone on the same network can read the decks. For code that must stay on this machine, use `--host 127.0.0.1` and say so in the report. When another program holds the port, choose another with `--port`. When the port already serves another flashrepo app, stop that one with the command the error prints, then start again.

## Verify

- `curl -s -o /dev/null -w "%{http_code}" http://localhost:4330/flashrepo/` prints `200`.
- With a browser tool: open `http://localhost:4330/flashrepo/#<id>`. The first card shows the deck's first entity. Flip it and read the back. Open `#<id>/<card id>` for one relation card and check that every answer is listed. Repeat at a phone-sized viewport (390 by 844) and check that the page does not scroll sideways.
- Without a browser tool: say that the page was not opened.

## Controls

- Click, tap, Space or Enter on the card: flip.
- `›`, Right arrow or swipe left: next card. `‹`, Left arrow or swipe right: previous card.
- Again (`1`) and Got it (`2`) on the back: a missed card comes back later in the session; known cards are stored in the browser for each deck.
- Home: first card. The end panel offers Review missed, Start over and Reset progress.
- `#<deck>/<card id>` in the URL opens one card.

## Files

| Path | Role |
| --- | --- |
| `<skill-dir>/scaffold.mjs` | Creates or refreshes the app: copies the engine, writes missing files, syncs the deck script tags. |
| `<skill-dir>/check.mjs` | Validates the decks, their evidence and the deck script tags. |
| `<skill-dir>/serve.mjs` | The server. |
| `<skill-dir>/engine/` | `runtime.js` and its types, `runtime.d.ts`. Copied into every app. |
| `<skill-dir>/starter/deck.js` | A deck about flashrepo itself, used when an app has no deck yet. |

## Reference files (load only what the task needs)

| File | Load when |
| --- | --- |
| `deck-format.md` | writing or changing a deck file |
| `inventory.md` | finding entities and relations |
| `card-rules.md` | writing or reviewing card text |
