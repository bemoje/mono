# @bemoje/spreadsheet

## 0.2.0

### Minor Changes

- 24eb4d9: Breaking: `A1ToColRow`, `colRowToA1`, `colToLetter` and `letterToCol` take `{ zeroIndexed: true }` in place of a `true` as their second argument: `colToLetter(0, { zeroIndexed: true })`.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The TSDoc no longer holds an example where the use is obvious. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- Updated dependencies [5b6cded]
- Updated dependencies [ee0f802]
- Updated dependencies [4324073]
- Updated dependencies [cee97c6]
- Updated dependencies [0bf7a98]
  - @bemoje/regex@5.0.0

## 0.1.0

### Minor Changes

- 33038b0: First release. `colToLetter` and `letterToCol` convert between a column number and its letters, `colRowToA1` and `A1ToColRow` between a column and row and A1 notation. `readCsvFile` reads the rows of a CSV file and `streamCsvFile` streams them.
