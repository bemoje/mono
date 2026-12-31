# @bemoje/tags

## 0.1.5

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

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
