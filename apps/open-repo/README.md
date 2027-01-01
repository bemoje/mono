# @bemoje/open-repo

Finds a local repo by a few letters of its name and opens it in the editor.

## Installation

```sh
npm install -g @bemoje/open-repo
```

It is started by `orepo` or `open-repo`.

## Usage

```sh
orepo                  # the prompt with every repo: type to narrow, enter opens
orepo mono             # opens mono at once
orepo open config      # a repo that is named as a command
orepo config edit      # edit the config file
orepo config history   # where the copies of earlier configs are: orepo config restore <file> goes back to one
```

A search picks the repo whose name it is, or else the only one with it in its name, in any case. When several have it, the prompt starts with it typed.

The search is the command `open`, which is put in front when the first word that is no option is no command: `orepo --debug mono` does what `orepo mono --debug` does. So `config` and its alias `c` are commands, not searches: `orepo open c` searches for `c`.

With only options, `orepo --debug` opens the prompt, but `--help` and `--version` are those of the app. `--debug` shows the stack trace of an error.

## Completion

Tab completes the commands and flags of `orepo` and `open-repo` with this line in the profile of your shell:

```powershell
# $PROFILE, of PowerShell 7 or Windows PowerShell 5.1
if (Get-Command open-repo -ErrorAction SilentlyContinue) { open-repo completion powershell | Out-String | Invoke-Expression }
```

```bash
# ~/.bashrc
command -v open-repo >/dev/null && eval "$(open-repo completion bash)"
```

The options of a search, as `--repo-globs`, are completed after `open`. `completion` is a command, so `orepo open completion` searches for a repo of that name.

## Config

Set the globs of your repo directories first, with `orepo config edit`, as the default of an option of `open`:

```json
{
  "defaults": {
    "open-repo open": { "repoGlobs": ["~/repos/*", "C:/work/*/repos/*"], "ideLaunchCommand": "code -n" }
  }
}
```

- `--repo-globs <globs...>` (`repoGlobs`): every directory they match is a repo, with or without a `.git`; a directory inside another one that matched is not listed. `~` at the start is the home directory. They are read at each start. The option takes every word after it, so write it last: `orepo mono --repo-globs '~/repos/*'`.
- `--ide-launch-command <command>` (`ideLaunchCommand`): the command that opens a repo, `code` by default. The directory is its last argument. Quote a path with spaces: `"\"C:/Program Files/x/x.exe\" -n"`. It is started without a shell.

`orepo config defaults` prints those that hold now. A config of an earlier version is moved to this shape as it loads, and kept in the history. A mistake in the config stops `open`, with an error that names the entry; `orepo config edit` still runs.
