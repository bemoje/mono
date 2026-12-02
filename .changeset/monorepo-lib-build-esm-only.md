---
'@bemoje/monorepo': major
---

The build of a lib is an ES module only:

- `getLibBuiltFiles()` lists `package.json`, `README.md`, `lib/index.js`, `lib/index.d.ts` and `lib/index.js.map`. It no longer lists `lib/index.cjs`, `lib/index.d.cts` and `lib/index.cjs.map`.
- `createLibPublishedPackageJson` writes `exports` for `.` and `./*` with the conditions `types` and `default`, where it had `import` and `require`, so that `require()` on node 22.12 and later reaches the ES module. `main` is `./lib/index.js`, the `module` field is gone, and `engines.node` is the node range of the root package.json's `engines`, when it has one.
- `getChangesetStatus` counts `engines` among the fields of the root package.json that every build reads.
