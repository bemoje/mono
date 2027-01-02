---
'@bemoje/open-repo': minor
---

The settings `repoGlobs` and `ideLaunchCommand` are options of `open` now, `--repo-globs` and `--ide-launch-command`, whose defaults the config sets: `"defaults": { "open-repo open": { "repoGlobs": ["~/repos/*"] } }`. `config defaults` prints those that hold. A command also takes the options it inherits, as `"open-repo open": { "debug": true }`. Each option has an environment variable too, as `OPEN_REPO_OPEN_REPO_GLOBS`, which goes before the config and after what is typed; a comma always parts a list in one. A config of before is moved when a command runs, never by the help or the version, and kept in the history. No config file is written before something is saved to it, or `config edit` opens it. A mistake in the config stops `open`, or the command whose defaults it is in, not `config`, the help or the version, and `config check` lists every mistake.

Tab completes the commands and flags of `orepo` and `open-repo` in PowerShell and bash, with one line in the profile of the shell: `orepo completion install <powershell|bash>` adds it, after asking, and `orepo completion uninstall` takes it out. `orepo --help` lists the options of a search too. `completion` is a command now: search for a repo of that name with `orepo open completion`.
