---
'@bemoje/devkit': patch
---

- `fix-missing-dependencies` checks every lib and every app when none is named: it named `apps/package-runner`, which does not exist, so `pkg-runner` and `linkedin-resume` were never checked.
- `missing-tsdoc-files`: a summary is no longer cut at an `@` inside it, an export is no longer found by a longer name that starts with its own, and the comment `// @ignore missing-tsdoc-files` exempts only the exports of its own file, where it exempted nearly every export of every lib.
- `build-readme`: each export links to its own file (`thisify` linked to `dethisify.ts`), a README without both markers is an error (the list went to its top), and the descriptions of the packages come from the installed ones, so it works offline.
- `fix-index-ts --add-to-staged` stages nothing when nothing changed, and stages each file as an argument of its own.
- `fix-empty-files` leaves node_modules and dist alone.
- `clear-node-modules` installs everything again, as it says.
