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

The search is the command `open`, which is put in front of a first word that is no command and no option. So `config` and its alias `c` are commands, not searches: `orepo open c` searches for `c`. Options go after the search (`orepo mono --debug`).

`--help` and `--version` do what they say, and `--debug` shows the stack trace of an error.

## Config

Set the globs of your repo folders first, with `orepo config edit`:

```json
{
  "repoGlobs": ["~/repos/*", "C:/work/*/repos/*"],
  "ideLaunchCommand": "code -n"
}
```

- `repoGlobs`: every folder they match is a repo, with or without a `.git`; a folder inside another one that matched is not listed. `~` at the start is the home folder. They are read at each start.
- `ideLaunchCommand`: the command that opens a repo, `code` by default. The folder is its last argument. Quote a path with spaces: `"\"C:/Program Files/x/x.exe\" -n"`. It is started without a shell.
