# Inventory: finding entities and relations

How to mine one part of a codebase for a deck. Read before you write: every entity and relation needs evidence that you opened in this session (`deck-format.md`, Evidence).

## Reading order

1. The README and any written explanation or specification of the subject. They name the concepts, the rules and the limits, usually in the code's own words.
2. Types: struct and record declarations, schemas, enums and constants.
3. Behaviour: validation, state changes, error paths, and the functions the written material names.

Read large files by range, or search them for declarations. Note each candidate with its path and the exact line you would anchor on.

## Entities by kind

| Kind | Where to find it |
| --- | --- |
| `module` | packages, libraries, directories with a README, programs |
| `struct` | type and class declarations used as records, schemas, the shape of an input or an output |
| `object` | things with identity and state at run time: a variable that carries the answer, a session, a connection, a queue |
| `enum` | closed sets of values: enum declarations, constant groups, state lists, a `switch` over a fixed set |
| `error` | exception classes, error codes, exit codes, the messages a failed check prints |
| `invariant` | statements that something must hold, checks that reject, conditions a loop or a branch maintains |
| `constant` | limits and fixed values, defaults, inputs that never change after they are read |
| `directory`, `file` | paths the code lives in, reads or writes |
| `concept` | ideas the material names without a single declaration: a strategy, a step of an algorithm, a case split |

Name an entity the way the code or its docs name it. Merge duplicates: two spellings of one idea are one entity.

## Relations by verb

| Verb | Where to find it |
| --- | --- |
| `has-a` | a single field, a single member, one step that contains another |
| `has-many` | arrays, lists, maps, loops over records, a case split |
| `indexed-by` | map keys, lookup tables, the key a store uses |
| `part-of` | containment seen from the part: a file in a directory, a record in a file |
| `has-type` | a variable's or field's type, a value drawn from a closed set |
| `implements` | interfaces, protocols, a program or function that carries out a described strategy |
| `extends` | inheritance, embedding, a case that adds to another case |
| `requires` | preconditions, the operands of a formula, limits a thing must respect |
| `guarantees` | postconditions, results, and the error a broken rule produces |
| `is-like` | an honest analogy to another entity or to a well-known idea; say where it stops |

Use a verb only where the material supports it. When two verbs fit, choose the one a reader would ask about: "What does `need` require?" tells more than "What is `need` part of?".

## Targets

- A package-sized subject: 40 to 70 entities. A single file: 10 to 25.
- Every entity takes part in at least one relation.
- Where the code has both a rule and the failure that enforces it, record both: the rule as `requires`, the failure as `guarantees`.
- Each limit is a `constant`, linked to what it limits.

## Order

Order `entities` so that each card builds on earlier ones: overview (directories, files, modules, the main concepts), records (structs, enums), state (objects), steps and rules (concepts, invariants), limits (constants), failures (errors). Relation cards follow their `from` entity, so place an entity after the entities its relations point to when you can.
