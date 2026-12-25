# @bemoje/tags

## 0.1.4

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.

## 0.1.3

### Patch Changes

- b36c63c: The README shows how to ask the tags: index the paths once, then query.

## 0.1.2

### Patch Changes

- 0857881: An internal file exports one name, the name of the file: a type or helper that another file uses has a file of its own, and one that only its file uses is no longer exported. No API changed: the index and the `exports` are as they were.
- c74c721: Internal files export by name and not as a default export. No API changed: the index and the `exports` are as they were.
- 46039c1: The README marks the exports list as generated and overwritten.

## 0.1.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 0.1.0

### Minor Changes

- 8e37b9c: First release. Typed tags for paths: `defineTags` declares each tag as globs or made of other tags (`any`, `all`, `not`), `indexTags` tags a list of paths once, and queries (`filesTagged`, `tagsOf`, `untaggedFiles`, `filesByTag`, written as words with `parseTagQuery`) ask the index. `globsOf` says a query as globs for a tool that takes only patterns, and `tagProblems` says what is wrong with the definitions.
