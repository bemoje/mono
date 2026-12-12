---
'@bemoje/bfind': major
---

The terms of the path of `bfind files` are globs, given by `-f, --filepath [globs...]` (was `-p, --path`), and `-g, --glob` is gone. On the command line they are given by `-f` only: `bfind f src` is an error, `bfind f -f src` searches. In the prompt, the words typed before any option are globs of the path, as before. A glob without wildcards is found anywhere in the path, as a term was. One with wildcards (`src/*.ts`) must match the path to its end, at any depth unless it is absolute, so a `[`, `(`, `{`, `*` or `?` in a term is no longer text: a `[` in a path is written `[[]`. Wildcards do not count for the two characters that a search starts from.

The file types are gone: `-t, --type`, `bfind config types`, and `ignoreTypes` and `types` of the config, which are left unused in a config that has them, and the counts of the types of `bfind index -c`. A preset of the config groups extensions in place of a type: `"presets": { "ts": "-e ts tsx mts cts" }`. `-e` takes extensions with or without the dot, separated by spaces, not `|`. To leave files of a type out of the index, use `ignoreFileExtensionsGlob` or `ignoreFilenamesGlob` of the config.

A search can ignore: `-F, --ignore-filepath [globs...]` takes globs that the path must not match, and `-E, --ignore-ext [exts...]` extensions to leave out. A glob of the path with `!` before it is ignored too (`src !test`). `-b, --basename [globs...]` and `-B, --ignore-basename [globs...]` take globs of the name of the file alone: `-b *.test.ts -B e2e`. What is ignored only narrows a search: it starts none.

A search saved before, which `-l` types again, is read by the options as they are now: edit one that has `-p`, `-f`, `-g`, `-x` or `-t`.
