---
'@bemoje/devkit': patch
---

- `fix-workspace-imports` rewrites only the import statement it reports. It replaced the package name everywhere in the file, so a second import of the workspace got the first one's target, and a subpath import or a plain string holding the name was changed too. It now exits with an error when an import could not be fixed.
- `fix-missing-dependencies` exits with an error when one of its `yarn add` commands fails. It exited with 0.
- `fix-dash-chars` fixes the files git tracks and the new ones it does not ignore, dot folders such as `.changeset` included, and leaves alone what git ignores. A file that is not UTF-8 text is never rewritten. It needs a git repo now.
- `fix-index-ts` writes `export {}` as the index of a lib that exports nothing, so `fix-empty-files` no longer deletes an index that `fix-index-ts` then writes again.
- `create-libs-workspace` formats the files it writes with prettier (`tsconfig.paths.json` failed `prettier-check` after it), and the README of a new lib has the markers that `build-readme` writes the lib's exports between.
