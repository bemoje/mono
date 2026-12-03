---
'@bemoje/eslint': minor
---

Two new rules, for a project where a file exports one name and is named as it (`src/foo.ts` exports `foo`).

- `one-named-export` reports a file that exports more than one name, on each name after the first. Names are counted, not statements: the overloads of a function are one name, and so are a value and a type of the same name. `export * from` is not counted, so an index of re-exports is left alone. A default export is allowed only as the file's named export under a second name (`export function foo` and `export default foo`), so the export has one name everywhere; any other default export is reported. With `{ matchFilename: true }` the one name is also the name of the file.
- `unique-export-names` reports a file whose name another file has, in another folder, among the files that the globs of its option `files` name (from ESLint's cwd; a glob that starts with `!` leaves files out): `['libs/*/src/*.ts', 'libs/*/src/types/*.ts']` makes sure that no two libs export the same name. An index and a file with a semantic extname prefix (`.test.`, `.spec.`, `.example.`, `.benchmark.`, `.temp.`, `.wip.`, `.d.`) are never counted. The rule reads file names only, lists the files once per lint run, and lists them again after five seconds in an editor. It lists them with Node's own `fs.globSync`, so it needs Node 22.14 or newer.

Neither is in the recommended config of `eslintPluginBemoje()`: both are for the files a project chooses. Turn them on in a config block with `files`.
