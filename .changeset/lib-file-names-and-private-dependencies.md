---
'@bemoje/monorepo': minor
'@bemoje/devkit': patch
---

Two things that went wrong silently now fail and say what to do.

- `fix-index-ts` fails for two files of a lib that have the same name (`src/one/types.ts` and `src/two/types.ts`). An entry of a lib's `exports` is the name of a file without its folders, so the two were one entry, which stood for the last of them, and the other could not be imported by itself. It still writes everything else first. `createLibIndexFiles` returns them as `problems`.
- `publish` refuses a build that depends on a workspace that is private (in its dependencies or peer dependencies): npm does not have that workspace, so the published package could not be installed. It fails before anything is published, and not for a version that npm already has. `getPrivateWorkspaceDependencies` is new in `@bemoje/monorepo`.
