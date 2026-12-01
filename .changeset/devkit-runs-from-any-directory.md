---
'@bemoje/devkit': patch
---

devkit finds the repo by the package.json that has `workspaces`, from the directory it is started in and up:

- Every command works from any directory inside the repo. The repo root was the directory devkit was started in (or, run from source, a folder named `mono`), so from anywhere else a command failed or found nothing.
- Outside a repo, `--help` and `--version` work, and a command says that there is no repo and exits with 1. devkit failed at startup there.
- devkit.config.json is written by `config` and `create-libs-workspace` only. Every run of any command rewrote it.
- `config` opens the file with the `openFileInIDE` command of devkit.config.json. It ran the built-in `code {{filepath}}`, whatever the file said.
