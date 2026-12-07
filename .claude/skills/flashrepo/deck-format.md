# Deck format

One file per deck: `<app>/decks/<id>.js`, a plain script that calls `FlashRepo.deck` once. `runtime.js` loads first and defines `FlashRepo`; `index.html` loads every deck file (`scaffold.mjs` writes those tags). The file name must equal the deck `id`. Types: `runtime.d.ts` (`FlashRepo.Deck`).

## Example

A small deck in the style of `flashrepo/decks/chip-exchange.js` in the flashrepo repository:

```js
// Flashcard deck for flashrepo (runtime.js). Format: deck-format.md in the flashrepo skill.
FlashRepo.deck({
  id: "chip-exchange",
  title: "Chip Exchange",
  subject: "examples/chip-exchange",
  summary: "The exchange at the heart of the Chip Exchange solution.",
  entities: [
    { id: "example-dir", kind: "directory", name: "examples/chip-exchange/", text: "The Chip Exchange example. `README.md` holds the explanation and `solution.cpp` holds the C++ code.", path: "examples/chip-exchange" },
    { id: "exchange", kind: "concept", name: "Exchange", text: "The trade the solution is built on: `cb` units of `b` are turned into `ca` units of `a`.", path: "examples/chip-exchange/README.md", anchor: "Each time we trade $cb$ units of $b$, we gain $ca$ units of $a$" },
    { id: "cb", kind: "constant", name: "cb", text: "The units of `b` that one exchange costs.", path: "examples/chip-exchange/README.md", anchor: "Each time we trade $cb$ units of $b$" },
  ],
  relations: [
    { from: "exchange", verb: "requires", to: "cb", text: "One exchange uses up `cb` units of `b`.", path: "examples/chip-exchange/README.md", anchor: "Each time we trade $cb$ units of $b$" },
    { from: "exchange", verb: "part-of", to: "example-dir", text: "The explanation in the folder's `README.md` describes the exchange.", path: "examples/chip-exchange" },
  ],
});
```

## Fields

`validate` in `runtime.js` enforces these rules and `check.mjs` reports every message. A text field is a string that is not blank after trimming.

| Field | Rule |
| --- | --- |
| `id` | lower-case kebab-case (`a-z`, `0-9`, single `-` between parts), at most 48 characters; equals the file name |
| `title` | text, at most 80 characters |
| `subject` | text, at most 120 characters: the skill argument the deck is about |
| `summary` | text, at most 240 characters; shown in the deck list |
| `entities` | 1 to 500 entities, in the order they should be learned |
| `entities[].id` | kebab-case as above, at most 48 characters, unique in the deck |
| `entities[].kind` | one of the kinds below |
| `entities[].name` | text, at most 80 characters: the question side of the card |
| `entities[].text` | text, at most 280 characters: the answer side of the card |
| `relations` | at most 2000 relations |
| `relations[].from`, `.to` | ids of two different entities of this deck |
| `relations[].verb` | one of the verbs below |
| `relations[].text` | text, at most 240 characters: why the relation holds |
| `path`, `anchor` | evidence, on every entity and relation (see Evidence) |

The same `(from, verb, to)` may appear once. In `text`, backticks mark code: the card shows the enclosed text in a monospace font.

## Kinds

| Kind | What counts | Example |
| --- | --- | --- |
| `module` | a package, library or component | `runtime.js` (starter deck) |
| `object` | a thing with identity and state at run time | `need`, `x` (Chip Exchange deck) |
| `struct` | a record shape, type or schema | `Test case input`, `ll` (Chip Exchange deck) |
| `enum` | a closed set of values | `Kinds`, `Verbs` (starter deck) |
| `error` | an error code or failure the code raises | an exception class, an exit code |
| `invariant` | a rule that must always hold | `Zero when already enough` (Chip Exchange deck) |
| `constant` | a fixed limit or value | `ca`, `cb`, `fa` (Chip Exchange deck) |
| `directory` | a directory the code lives in or uses | `examples/chip-exchange/` |
| `file` | a file the code reads or writes | `solution.cpp` |
| `concept` | an idea the code or its docs name | `Exchange`, `Worst-case strategy` |

## Verbs

A relation reads `from` verb `to`. The card asks "`<from name>` `<card wording>` …?" and lists every `to` for that verb.

| Verb | Card wording | Meaning | Example |
| --- | --- | --- | --- |
| `has-a` | has a | holds exactly one of | Test case input has a fa |
| `has-many` | has many | contains many of | Test case loop has many Test case input |
| `is-like` | is like | an honest analogy; the text says where it stops | a result cache is like a memo table |
| `implements` | implements | provides the behaviour of | solution.cpp implements Worst-case strategy |
| `extends` | extends | builds on and adds to | Expensive exchange extends Cheap exchange |
| `indexed-by` | is indexed by | is looked up by | Known cards is indexed by Deck file (starter deck) |
| `part-of` | is part of | is contained in | solution.cpp is part of examples/chip-exchange/ |
| `requires` | requires | needs, as a precondition or limit | need requires fa |
| `guarantees` | guarantees | ensures, as a postcondition or the error a broken rule produces | Exchange guarantees ca |
| `has-type` | has type | its value or schema is | x has type ll |

Direction matters: `part-of` points from the part to the whole, `has-many` from the whole to the parts. State a fact in one direction only, unless each direction says something different.

## Evidence

- `path`: relative to the checkout root, `/` separators; no leading or trailing `/`, no `.` or `..` segment, no `\`. It must exist (`check.mjs`).
- `anchor`: an exact substring of one line of the file at `path`, at most 160 characters. Required when `path` is a file; not allowed when `path` is a directory.
- Prefer a declaration line (`ll need = fa - a;`, `const KINDS = [`) or a sentence of a written explanation. Avoid alignment whitespace and line numbers: both drift.
- After a source changes, `node <skill-dir>/check.mjs <id>` reports each anchor that no longer matches. Open the file, find where the fact now lives, and update `anchor`, `path` or the card text.

## Cards

`FlashRepo.cards(def)` derives the cards; a deck file stores none.

1. For each entity, in `entities` order: an entity card with id `<entity id>`. Front: kind and name. Back: `text` and the evidence.
2. Right after it, for each verb the entity uses as `from`, in the order of the Verbs table: a relation card with id `<entity id>.<verb>`. Front: "`<name>` `<card wording>` …?" and the number of answers. Back: every target in the order written, with its kind, the relation `text` and its `path`.

Relation cards follow their `from` entity, so an entity's relations are asked right after the entity is introduced. Order `entities` accordingly (`inventory.md`).

## Links

The page address ends in `#<deck id>/<card id>`, for example `#chip-exchange/test-input.has-a`. `#<deck id>` opens the deck at the first card that is not known yet. The address follows the current card, so a copied address opens the same card.
