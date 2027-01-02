# @bemoje/open-repo

## 0.2.0

### Minor Changes

- f42dc57: The settings `repoGlobs` and `ideLaunchCommand` are options of `open` now, `--repo-globs` and `--ide-launch-command`, whose defaults the config sets: `"defaults": { "open-repo open": { "repoGlobs": ["~/repos/*"] } }`. `config defaults` prints those that hold. A command also takes the options it inherits, as `"open-repo open": { "debug": true }`. Each option has an environment variable too, as `OPEN_REPO_OPEN_REPO_GLOBS`, which goes before the config and after what is typed; a comma always parts a list in one. A config of before is moved when a command runs, never by the help or the version, and kept in the history. No config file is written before something is saved to it, or `config edit` opens it. A mistake in the config stops `open`, or the command whose defaults it is in, not `config`, the help or the version, and `config check` lists every mistake.

  Tab completes the commands and flags of `orepo` and `open-repo` in PowerShell and bash, with one line in the profile of the shell: `orepo completion install <powershell|bash>` adds it, after asking, and `orepo completion uninstall` takes it out. `orepo --help` lists the options of a search too. `completion` is a command now: search for a repo of that name with `orepo open completion`.

### Patch Changes

- 7a2f455: `bfind` and `open-repo` no longer load `fs-extra`, and `resolveDirpathGlobs` does not either: `node:fs` is used, so a search, a build of the index and opening a repo load less.
- 2aed1c4: A config file that is no JSON is reported with its line and column. linkedin-resume leaves one that has every setting as it is written.
- 5ba4edf: The README lists every command with its help.
- 5d55b0a: Rebuilt with the current versions of the libraries that are bundled into it.

## 0.1.2

### Patch Changes

- 5e85bfe: Rebuilt with the current versions of the libraries that are bundled into it.

## 0.1.1

### Patch Changes

- 2124b90: No color where `NO_COLOR` is set and not empty.
- c7d23a9: Messages and docs say `directory`.
- 856dad0: Output to a pipe or a file has no color. `FORCE_COLOR=1` keeps it, also where `NO_COLOR` is set.
- b401102: Rebuilt with the current versions of the libraries that are bundled into it.

## 0.1.0

### Minor Changes

- bf6646d: First release. `orepo` (or `open-repo`) finds a local repo by a few letters of its name and opens it in the editor.
