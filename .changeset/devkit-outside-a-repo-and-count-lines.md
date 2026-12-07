---
'@bemoje/devkit': patch
---

- Outside a monorepo a command is no longer stopped with the line `devkit works on a monorepo: ...`: it fails where it first asks for the repo, with `No package.json with "workspaces" in ...`.
- `reports count-lines` names its last column `lines`.
- The `[START]` line of a command shows its summary, and nothing for a command without one.
