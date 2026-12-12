---
'@bemoje/bfind': major
---

The terms of the path of `bfind search` are globs, and `-g, --glob` is gone. A glob without wildcards is found anywhere in the path, as a term was. One with wildcards (`src/*.ts`) must match the path to its end, at any depth unless it is absolute, so a `[`, `(`, `{`, `*` or `?` in a term is no longer text: a `[` in a path is written `[[]`. Wildcards do not count for the two characters that a search starts from. A search saved with `-g` or `-x` finds nothing when `-l` types it again: those are read as globs of the path.

A search can ignore: `-P, --ignore-path [globs...]` takes globs that the path must not match, `-E, --ignore-ext [exts...]` extensions and `-T, --ignore-type [types...]` file types to leave out. A glob of the path with `!` before it is ignored too (`src !test`); `-g '!*.json'` found only files whose name starts with `!`. What is ignored only narrows a search: it starts none.
