---
'@bemoje/monorepo': minor
---

A lib can declare the platform it runs on, and what ties a lib to node can be read from its source.

- `getLibPlatform(workspace)` reads `"devkit": { "platform": "node" | "neutral" }` from a workspace's package.json: the value (type `LibPlatform`), or undefined when there is none. Any other value throws.
- `getLibNodeTies()` returns, for every lib of the repo, the reasons that tie it to node (type `NodeTie`): a node built-in imported by its source, a package from which a built-in is reached, source that does not typecheck without node's types, and an import from another lib that is tied. A lib with no reason runs anywhere.
- `createDependencyGraph` has two new options: `followPackages` also follows imports into the packages in node_modules, and `resolveFor: 'browser'` resolves them as a browser bundler does. Without them it returns what it did.
- `getAppBuildOptions` accepts the `platform` key in the `devkit` field, where it refused every key but `build`.
