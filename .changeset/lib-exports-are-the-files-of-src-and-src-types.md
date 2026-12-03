---
'@bemoje/monorepo': major
'@bemoje/devkit': minor
---

The exports of a lib are the files directly in its `src/` and `src/types/` folders, one export a file, named as the file.

- `createLibIndexFiles` reads only the files directly in `src/` and in `src/types/` (which may be missing). A file in any other folder of `src/` is internal to the lib, and no longer in its index or its `exports`. A folder with an `index.ts` of its own is no longer exported as that folder, and a folder or file named `internal` is no longer a special case: `src/foo.internal.ts` is a file of `src/` like any other.
- The index re-exports each file of `src/`, then of `src/types/`, each folder sorted, by its own name and nothing else of it, so that no other name of a file can get out of the lib: `export { foo } from './foo'`, and `export type { Foo } from './types/Foo'` for a name the file exports as a type only. It no longer writes `export * from`. The `exports` of the package.json have `"./foo": "./src/foo.ts"` for a file of `src/` and `"./Foo": "./src/types/Foo.ts"` for a file of `src/types/`.
- Each of those files exports one name, the name of the file: a value (function, class, const, enum) in `src/`, a type (interface, type alias) in `src/types/`. It may also be the default export of the file (`export default foo`). `createLibIndexFiles` returns a problem for a file that exports nothing, more than one name, a name other than its own, another default export or `export * from`; for a type in `src/` and a value in `src/types/`; and for a name that is a file in both folders, which is one entry of the `exports`. A file with a problem is still in the index when it exports its own name, as the kind it exports it as (so that the index of a misplaced file still loads), and is not in the index when it does not. What a file exports is read with the TypeScript parser alone, without a type checker.
- The test of the index is `src/tests/index.test.ts`, and imports `'../index'`. `fix-index-ts` writes it there, and removes the old `src/index.test.ts` (with `--add-to-staged`, it stages the removal).
- `fix-index-ts` fails for every problem, after it wrote everything else, with each problem printed and what to do about it.
