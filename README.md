# flashrepo

Gamified understanding of source code via flashcards.

flashrepo is an agent skill. Point it at one part of a codebase and it writes a flashcard deck about it: one card per entity (a module, struct, enum, error, invariant, constant, file or concept) and one card for each verb that links that entity to others (has a, has many, requires, guarantees and six more). Every card cites the file it was read from, and a checker verifies each citation. Decks run in a static page with no dependencies, on desktop and on phones.

## Try it

Online: [elefthei.github.io/flashrepo](https://elefthei.github.io/flashrepo/) lists every example, and each example has its own flashcard page, for example [elefthei.github.io/flashrepo/chip-exchange/](https://elefthei.github.io/flashrepo/chip-exchange/). Decks about other repositories have pages too, for example [elefthei.github.io/flashrepo/ticl/](https://elefthei.github.io/flashrepo/ticl/) on the temporal and separation lemmas of [TICL](https://github.com/vellvm/ticl). The site is rebuilt from `main` on every push.

To run it yourself you need Git and Node.js 20 or later.

```bash
git clone https://github.com/elefthei/flashrepo.git
cd flashrepo
npm run serve
```

Open `http://localhost:4330/flashrepo/`. The repository ships one deck for each example in `examples/`, each written with the skill from that example's folder. `npm run stop` stops the server.

The server listens on `0.0.0.0:4330`, so a phone on the same network can open the address printed under "your network". To keep the cards on your machine, run `npm run serve -- --host 127.0.0.1`.

## Use the skill

Open the repository in a coding agent that reads skills from `.claude/skills/` and call the skill with the part of the code you want to learn:

| Agent | Command |
| --- | --- |
| Claude Code | `/flashrepo examples/chip-exchange` |
| omp | `/skill:flashrepo examples/chip-exchange` |

The agent reads the code, writes or updates `flashrepo/decks/<id>.js`, runs the checker and starts the server at `http://0.0.0.0:4330/flashrepo/`.

To use the skill in another repository, copy the folder `.claude/skills/flashrepo/` into that repository's `.claude/skills/`. It needs nothing besides Node.js.

## Cards and controls

Each entity gets a card that asks what it is. Each verb an entity uses gets a card that asks for its targets, for example "Test case input has a …?".

- Click, tap, Space or Enter: flip the card.
- `›`, Right arrow or swipe left: next card. `‹`, Left arrow or swipe right: previous card.
- Again (`1`) and Got it (`2`) on the back: a missed card comes back later; known cards are remembered by the browser.
- `#<deck>/<card id>` in the address opens one card.

## Repository layout

| Path | Contents |
| --- | --- |
| `.claude/skills/flashrepo/` | The skill: `SKILL.md` with three reference files, the engine, and the scripts `scaffold.mjs`, `check.mjs` and `serve.mjs` |
| `flashrepo/` | The app: `index.html`, a copy of the engine, and `decks/` |
| `examples/` | Nine USACO 2026 Bronze solutions to try the skill on |
| `external/<name>/` | Decks about another repository: `decks/` and `source.json`, which names the page title, the repository and the commit the decks cite. The site serves them at `/<name>/` |
| `tests/` | Tests for the engine and the scripts |
| `scripts/pages.mjs` | Builds the GitHub Pages site: the examples index, the external deck pages and a copy of the app |
| `scripts/external.mjs` | Fetches each external repository at its commit into `.external/` and checks its decks against it |

## Development

```bash
npm test           # engine, scaffold, check and server tests
npm run check      # validate the decks in flashrepo/ against the files they cite
npm run check:external  # fetch each external/<name>/ source at its commit and validate its decks against it
npm run typecheck  # type-check the engine and the decks (fetches TypeScript through npx)
npm run pages      # build the GitHub Pages site into _site/
```

To publish a deck about another repository, write it there with the skill, copy its `decks/<id>.js` into `external/<name>/decks/`, and add `external/<name>/source.json` with the page `title`, the public `repository` URL and the full `commit` the deck was checked at. When that repository changes, update `commit` and rerun `npm run check:external`; it lists every anchor that moved.

## Credits and license

The code is under the MIT license (`LICENSE`). The explanations and solutions in `examples/` are by Stefan Dascalescu and come from [USACO Solutions](https://usaco-solutions.com/), which permits reuse with attribution to the original author; the MIT license does not cover them. The decks in `flashrepo/decks/` are derived from them.
