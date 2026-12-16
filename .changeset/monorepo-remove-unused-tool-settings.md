---
'@bemoje/monorepo': major
---

repo.config.ts: `tools.knip` and `tools.eslint.configuredBy` are gone: devkit's tasks take no files or config of them, as knip and ESLint keep their own caches. Remove them from your repo.config.ts; `parseRepoConfig` leaves each out with a problem until you do. `RepoConfig['tools']['eslint']` is `{ files }`, and `RepoToolFiles` (now the type of `tools.prettier`) keeps both fields. `RepoRootFile.installState` is gone, and `RepoRootFile.prettier` is new.
