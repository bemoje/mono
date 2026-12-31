# @bemoje/cli-config

## 0.0.6

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- e0b8fea: An error that comes from a bug is thrown, where it was taken for "nothing there" and passed over in silence: in `findPackageManagerOfDirectory` of run, `isLinuxProgramInstalled` of os, `config history` of cli-config, and the reading of the config, the index lock and the files searched of bfind. A file that is missing, locked or not valid is handled as before.
- Updated dependencies [4324073]
- Updated dependencies [44a83bb]
- Updated dependencies [2769685]
- Updated dependencies [2769685]
- Updated dependencies [fbd4493]
- Updated dependencies [2124b90]
- Updated dependencies [a98bc0c]
- Updated dependencies [5b6cded]
- Updated dependencies [c7d23a9]
- Updated dependencies [ee0f802]
- Updated dependencies [f82b6ea]
- Updated dependencies [247df60]
- Updated dependencies [a98bc0c]
- Updated dependencies [856dad0]
- Updated dependencies [ee0f802]
- Updated dependencies [4324073]
- Updated dependencies [cb17ee3]
- Updated dependencies [6f96d2d]
- Updated dependencies [cee97c6]
- Updated dependencies [e0b8fea]
- Updated dependencies [7e826e8]
- Updated dependencies [3ee82cb]
- Updated dependencies [c7d23a9]
- Updated dependencies [edf1e58]
- Updated dependencies [0bf7a98]
- Updated dependencies [e0b8fea]
  - @bemoje/cli@11.0.0
  - @bemoje/config@6.0.0
  - @bemoje/fn@4.0.0
  - @bemoje/os@4.0.0
  - @bemoje/run@0.3.0

## 0.0.5

### Patch Changes

- Updated dependencies [93d14e4]
- Updated dependencies [138f664]
- Updated dependencies [2e0a5db]
  - @bemoje/cli@10.0.0

## 0.0.4

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [0857881]
- Updated dependencies [c74c721]
- Updated dependencies [46039c1]
  - @bemoje/cli@9.0.1
  - @bemoje/run@0.2.2
  - @bemoje/config@5.0.2
  - @bemoje/os@3.0.4

## 0.0.3

### Patch Changes

- ba0166c: The subcommands of `configCommand` are added by their aliases and names (`'e | edit'`): the commands and their aliases are as before.
- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [8b5fa8f]
- Updated dependencies [1d43119]
- Updated dependencies [8b5fa8f]
- Updated dependencies [8e59a77]
- Updated dependencies [8e59a77]
- Updated dependencies [8b5fa8f]
- Updated dependencies [39d0f81]
- Updated dependencies [8b5fa8f]
- Updated dependencies [ba0166c]
- Updated dependencies [85bd235]
- Updated dependencies [e02daab]
  - @bemoje/cli@9.0.0
  - @bemoje/config@5.0.1
  - @bemoje/run@0.2.1

## 0.0.2

### Patch Changes

- Updated dependencies [70df8e0]
- Updated dependencies [5c794d6]
- Updated dependencies [5fff61f]
- Updated dependencies [3d311d7]
- Updated dependencies [749630f]
- Updated dependencies [39a003c]
- Updated dependencies [acd9dcc]
- Updated dependencies [514b6b6]
- Updated dependencies [4b61d60]
  - @bemoje/cli@8.0.0
  - @bemoje/config@5.0.0
  - @bemoje/os@3.0.3
