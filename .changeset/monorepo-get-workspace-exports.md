---
'@bemoje/monorepo': minor
---

New: `getWorkspaceExports(workspaces, root?)` lists what the entry file (src/index.ts) of each workspace exports, as TypeScript sees it: every name, through every `export * from` and `export { } from`, with its kind (function, class, enum, variable, namespace, interface or type), whether it is only a type, and the file that declares it. No code is run.
