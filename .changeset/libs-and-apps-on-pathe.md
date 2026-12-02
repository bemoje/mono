---
'@bemoje/config': patch
'@bemoje/fs': patch
'@bemoje/monorepo': patch
'@bemoje/os': patch
'@bemoje/stacktrace': patch
'@bemoje/tscode': patch
'@bemoje/devkit': patch
'linkedin-resume': patch
---

Paths are handled with `pathe` where they were handled with `upath`, in every call where the two return the same. What the functions return is unchanged.

- `@bemoje/tscode` and `linkedin-resume` no longer depend on `upath`. `@bemoje/config` did not use it and no longer lists it.
- `@bemoje/fs`, `@bemoje/monorepo`, `@bemoje/os`, `@bemoje/stacktrace` and `@bemoje/devkit` depend on both for now: the few calls where pathe differs (a walk up to the root of a drive, a UNC root, a comparison that ignores letter case, `toUnix`, `trimExt`) stay on `upath`.
- The README that `devkit build-readme` writes can describe pathe among the dependencies of the repo (`<!-- PATHE_INFO -->`).
