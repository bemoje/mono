---
'@bemoje/open-repo': minor
---

The settings `repoGlobs` and `ideLaunchCommand` are options of `open` now, `--repo-globs` and `--ide-launch-command`, whose defaults the config sets: `"defaults": { "open-repo open": { "repoGlobs": ["~/repos/*"] } }`. `config defaults` prints those that hold. A config of before is moved when a command runs, never by the help or the version, and kept in the history. No config file is written before something is saved to it, or `config edit` opens it. A mistake in the config stops `open`, not `config`, the help or the version, and `config check` lists every mistake.

Tab completes the commands and flags of `orepo` and `open-repo` in PowerShell and bash, with one line in the profile of the shell: see `orepo completion powershell --help` or `orepo completion bash --help`. `orepo --help` lists the options of a search too. `completion` is a command now: search for a repo of that name with `orepo open completion`.
