---
'@bemoje/monorepo': patch
---

`getImportedPackageNames` no longer follows an import into a package that `node_modules` links to a folder outside it, as yarn installs a workspace: it named the packages that the linked package imports as if the given files imported them.
