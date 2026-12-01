---
'@bemoje/devkit': patch
---

- The published package lists `typescript` as a dependency, next to `dependency-cruiser`. Installed by itself (`npx @bemoje/devkit`), `fix-missing-dependencies` and the `list-imported-...` commands found no dependency in any TypeScript file: dependency-cruiser reads TypeScript only with the `typescript` package installed beside it.
- `missing-tsdoc-files`, `build-readme`, `list-import-statements` and `list-lib-module-exports` read what the libs export from their source, with TypeScript. They loaded every lib to find out, which ran the code of each and took several times as long.
- `list-lib-module-exports` prints the kind of each export (`[function]`, `[class]`, `[variable]`, `[enum]`, `[namespace]`) where it printed the value, and `list-import-statements` lists the libs by name.
