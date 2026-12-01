---
'@bemoje/devkit': patch
---

- `create-libs-workspace --dryRun` writes nothing: it wrote tsconfig.paths.json and all five files of the lib.
- `fix-workspace-imports` replaces a package name as it is (a dot in it matched any character), and says how many imports it fixed.
- `missing-coverage-files` names each file from the repo root also where the coverage summary has the drive letter in another case, reads the summary from the folder that vitest writes it to in the repo root, and fails by its exit code, without ending the process at once.
