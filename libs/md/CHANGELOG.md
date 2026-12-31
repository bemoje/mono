# @bemoje/md

## 0.2.0

### Minor Changes

- e1acfdb: New `mdFormatTable`: writes rows as a Markdown table, which `mdParseTable` reads back. It is `arrTableToMarkdown` of the array package, which is gone, and also takes readonly rows.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.

## 0.1.0

### Minor Changes

- 536cea6: First release. `mdWrapCodeBlock` wraps code in a fenced Markdown code block, `mdParseCodeBlock` reads the language and code of the first one in a text, and `mdParseTable` reads a table into rows of cells.
