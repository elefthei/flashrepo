# Card rules

Rules for the text on cards: entity `name` and `text`, relation `text`. Field limits are in `deck-format.md`.

## Writing

- One fact per card. An entity's `text` says what the thing is in one to three sentences, at most 280 characters. A relation's `text` says why the relation holds, at most 240 characters.
- Put exact identifiers in backticks: types, fields, functions, variables, files, values (`` `need` ``, `` `solve` ``, `` `b % cb` ``).
- Introduce a term before a card depends on it: order the entities so that a name appears before relation text uses it.
- Give a number with its meaning: "`4330`: the port the server listens on", not "`4330`".
- Plain words, short sentences, present tense. No praise and no filler such as "simply", "powerful" or "seamless".
- Say only what the cited source says. When the source is silent, leave the fact out.
- An `is-like` relation names what the two share and where the likeness ends ("Both store results for reuse. A memo table lives for one call; this cache is written to disk.").
- No secrets, credentials or personal data. Keep the attribution that a source asks for, for example the author of an explanation the deck is built on.

## Review checklist

Run `node <skill-dir>/check.mjs <id>` first: it catches schema errors, missing paths and anchors that are not found. Then check by hand:

- [ ] Each anchor's line states the fact on the card, not just a word that happens to match.
- [ ] Each `text` matches its source: values, names, limits and conditions.
- [ ] Each kind fits its entity (`deck-format.md`, Kinds) and each relation reads correctly as "`from` verb `to`".
- [ ] No two entities name the same thing, and no relation repeats another in the opposite direction without adding something.
- [ ] Every `is-like` states where the likeness ends.
- [ ] Every term a card uses is introduced by an earlier card or is common knowledge for a programmer.
- [ ] Nothing secret or personal.
