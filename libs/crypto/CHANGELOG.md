# @bemoje/crypto

## 4.0.0

### Major Changes

- e3625de: The `str` prefix of the hash functions is gone, and no old name is left as an alias. Only the names change.

  - `strHashToString`: `hashToString`.
  - `strHashToStringDJB2`: `hashToUint32DJB2`, as it returns a number.
  - `strHashToUint32Array`: `hashToUint32Array`.
  - `strHashToUint8Array`: `hashToUint8Array`.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.

## 3.0.4

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.

## 3.0.3

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.

## 3.0.2

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 3.0.1

### Patch Changes

- 7992897: Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

  For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.

## 3.0.0

### Major Changes

- 3a16fce: `encrypt` now seals what it encrypts (AES-256-GCM, where it was AES-256-CBC), and `decrypt` throws for a wrong key and for data that was changed, every time. Before, about one decryption in 260 with a wrong key returned a string of garbage and no error, and changed data was not noticed at all.

  - What `encrypt` returns has a new form: `gcm:`, then in hex a salt (32 characters), the IV (24), the authentication tag (32) and the data. It was the IV (32 characters) and the data. An earlier version of this package cannot decrypt it.
  - `decrypt` still decrypts what an earlier version encrypted, which it knows by the missing `gcm:`. For that data a wrong key is still not always noticed: encrypt it again to seal it.
  - The key is derived with a salt of its own for each call, where every call used the same one.
  - `decrypt` says what is wrong: `Could not decrypt: the key is wrong, or the data was changed`, or `Could not decrypt: this is not something that encrypt() returned`.

- c62ba4f: The lib is built on the Web Crypto API (`globalThis.crypto`) and no longer on node's `crypto` module and `Buffer`: it runs in a browser too. That makes its functions async.

  - `encrypt` and `decrypt` return a promise. What they write and read is the same, byte for byte: data encrypted before still decrypts, in both formats. A `decrypt` that fails rejects its promise, with the same two messages as before, also for the format from before `gcm:` (where node's own messages came through).
  - `strHashToBuffer` is now `strHashToUint8Array`: it returns a promise of a `Uint8Array`, not a `Buffer`.
  - `strHashToString` and `strHashToUint32Array` return a promise. Their results are the same.
  - The hash algorithms are the ones Web Crypto has: `sha1`, `sha256`, `sha384` and `sha512` (or `SHA-1`, `SHA-256`, `SHA-384`, `SHA-512`). md5, sha224, sha3, ripemd, blake2 and the rest are gone, from the type `TCryptoAlgorithm` too: the promise is rejected with a message that names the four.
  - `strHashToString` writes `hex`, `base64`, `base64url`, `latin1` and `binary`. The text encodings (`utf8`, `utf16le`, `ucs2`, `ascii`) are gone: a hash is not text.
  - `strHashToStringDJB2` returns the DJB2 hash for every string: an unsigned 32-bit integer. It let the number grow past 32 bits, so for a string of more than about ten characters it returned another number, often a negative one (`'The quick brown fox'` gave -1748763400 and now gives 2546203896). Hashes of short strings are the same; a stored hash of a longer string no longer matches.

- 5ff342d: The package is an ES module only. The CommonJS build is gone: there is no `lib/index.cjs`, `lib/index.cjs.map` or `lib/index.d.cts` any more, and the `module` field is gone, since `main` now points to the ES module, `lib/index.js`. The package holds `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`.

  - `import` works as before, of the package and of a subpath (`@bemoje/<name>/<function>`).
  - `require()` still works on node 22.12 and later, where node loads an ES module with `require()`. On an older node, `require()` of the package fails: use `import()` there.
  - TypeScript finds the types under `"module": "nodenext"` and `"moduleResolution": "bundler"`. Under `nodenext`, a CommonJS file gets them with TypeScript 5.8 and later, the first to know that `require()` loads an ES module.
  - The package.json declares `"engines": { "node": ">=24" }`, the versions of node it is built and tested with.

- e6ca1bd: The package exports its subpaths by name, and a bundler can now leave out what a program does not use.

  - `exports` names the package itself and one subpath for each file of the lib (`@bemoje/<name>/<function>`), where it had `./*`, which took any subpath. A subpath that names no file of the lib no longer resolves: import from the package itself, or from the subpath of the file. An editor now suggests the subpaths.
  - Every subpath is still the whole package, which is built into one file. What a program gets of it is up to its bundler, and that works now: the built file no longer sets the name of each function and class with a call, which no bundler could remove. A program that imported one function got about 90% of the lib, with esbuild and with rollup. Now it gets that function and what it uses: a few percent of a lib of plain functions (`@bemoje/array`, `@bemoje/iter`, `@bemoje/object`, `@bemoje/string`). A lib that sets up its classes when it loads (`@bemoje/cli`, `@bemoje/decorators`, `@bemoje/map`, `@bemoje/terminal`) is still kept nearly whole.

### Patch Changes

- 84bfbf6: Built from a repo where the package has the name it is published under. Nothing changes in the published package.
- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.

## 2.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.0.1

### Patch Changes

- fix build pipeline

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
