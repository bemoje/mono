# @bemoje/tags

## 0.1.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 0.1.0

### Minor Changes

- 8e37b9c: First release. Typed tags for paths: `defineTags` declares each tag as globs or made of other tags (`any`, `all`, `not`), `indexTags` tags a list of paths once, and queries (`filesTagged`, `tagsOf`, `untaggedFiles`, `filesByTag`, written as words with `parseTagQuery`) ask the index. `globsOf` says a query as globs for a tool that takes only patterns, and `tagProblems` says what is wrong with the definitions.
