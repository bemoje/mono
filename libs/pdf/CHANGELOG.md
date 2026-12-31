# @bemoje/pdf

## 0.1.1

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- c7d23a9: Messages and docs say `directory`.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

## 0.1.0

### Minor Changes

- e63302a: First release. `pdfGetPageTexts` and `pdfIteratePageTexts` read the text of the pages of a PDF file, and `pdfSplitPages` writes a file for each page. All three open a file with a password, and the files of its pages have the same.
