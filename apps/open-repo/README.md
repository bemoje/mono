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
orepo config check     # list every mistake of it, and the commands that each stops
orepo config history   # where the copies of earlier configs are: orepo config restore <file> goes back to one
```

A search picks the repo whose name it is, or else the only one with it in its name, in any case. When several have it, the prompt starts with it typed.

The search is the command `open`, which runs when the first word that is no option is no command: `orepo --debug mono` does what `orepo mono --debug` does. So `config` and its alias `c` are commands, not searches: `orepo open c` searches for `c`.

With only options, `orepo --debug` opens the prompt, but `--help` and `--version` are those of the app. `--debug` shows the stack trace of an error.

## Completion

Tab completes the commands and flags, also those of a search, of `orepo` and `open-repo`. A menu of PowerShell also shows the short flag and the description of each. One line in the profile of your shell does it: `open-repo completion install <powershell|bash>` adds it after asking, and `open-repo completion uninstall <powershell|bash>` takes it out again. `--profile <file>` names another profile than the default one, and `-y` does not ask.

`completion` is a command, so `orepo open completion` searches for a repo of that name.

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

Each option has a variable too, as `OPEN_REPO_OPEN_IDE_LAUNCH_COMMAND` and `OPEN_REPO_OPEN_REPO_GLOBS`, which goes before the config: the command line comes first, then the variable, then the config, then open-repo. A comma always parts a list in a variable, so a glob with one is for the config or the command line.

A command also takes the options it inherits, as `debug`: `"open-repo open": { "debug": true }` goes before what `"open-repo"` sets.

`orepo config defaults` prints those that the config and open-repo say. A config of an earlier version is moved to this shape when a command runs, never by the help or the version, and kept in the history. A mistake in the config stops `open`, or the command whose part of `defaults` it is in, with an error that names the entry; `orepo config` still runs, and `orepo config check` lists every mistake.

## Commands

<!-- COMMANDS_START generated, overwritten -->

### `open-repo`

```text
Usage open-repo [cmd] [opts] [name]

Aliases: orepo

Finds a local repo by a few letters of its name and opens it in the editor.

The repos are the directories that the --repo-globs of open match, set in the config: open-repo config edit.
The word open may be left out: "orepo mono" is "orepo open mono".

Open a repo in the editor: at once when the name picks one, else in a prompt.

Arguments
  [name]                              The name of the repo, or a part of it.

Options
  -D, --debug                         Show the stack trace of an error. (negate: --no-debug)
  -h, --help                          Display help information
      --ide-launch-command <command>  The command that opens a repo, which gets the directory as its last argument. It
                                      may have arguments (code -n), and quotes around a path with spaces. (default:
                                      code)
      --repo-globs <globs...>         Globs of the repo directories, such as ~/repos/*: every directory they match is a
                                      repo. ~ at the start is the home directory. It takes every word after it: write it
                                      last.
  -v, --version                       Print the version.

Commands
    | completion [opts]               Have Tab complete open-repo in PowerShell or bash.
  c | config [opts]                   The config file: edit it, see where it is, go back to an earlier one.
    | open [opts] [name]              Open a repo in the editor: at once when the name picks one, else in a prompt.

Each option can also be set by an environment variable: --ide-launch-command by OPEN_REPO_OPEN_IDE_LAUNCH_COMMAND.
```

### `open-repo open`

```text
Usage open-repo open [opts] [name]

Open a repo in the editor: at once when the name picks one, else in a prompt.

Arguments
  [name]                              The name of the repo, or a part of it.

Options
  -D, --debug                         Show the stack trace of an error. (negate: --no-debug)
  -h, --help                          Display help information
      --ide-launch-command <command>  The command that opens a repo, which gets the directory as its last argument. It
                                      may have arguments (code -n), and quotes around a path with spaces. (default:
                                      code)
      --repo-globs <globs...>         Globs of the repo directories, such as ~/repos/*: every directory they match is a
                                      repo. ~ at the start is the home directory. It takes every word after it: write it
                                      last.
  -v, --version                       Print the version.

Each option can also be set by an environment variable: --ide-launch-command by OPEN_REPO_OPEN_IDE_LAUNCH_COMMAND.
```

### `open-repo config`

```text
Usage open-repo config [cmd] [opts]

Aliases: c

The config file: edit it, see where it is, go back to an earlier one.

Options
  -D, --debug                Show the stack trace of an error. (negate: --no-debug)
  -h, --help                 Display help information
  -v, --version              Print the version.

Commands
  c | check [opts]           List every mistake of the config file, and the commands that each stops.
  d | defaults [opts]        Print the default that each option has now, in the form of the config.
  e | edit [opts]            Edit the config file in a text editor.
  h | history [opts]         Print where the copies of earlier configs are, and the newest of them.
  p | path [opts]            Print the path of the config file.
  R | reset [opts]           Reset the config to the defaults. The current one is kept as a copy.
  r | restore [opts] <file>  Replace the config with a file, such as a copy in the history. The current one is kept as a
                             copy.

Each option can also be set by an environment variable: --debug by OPEN_REPO_DEBUG.
```

### `open-repo config edit`

```text
Usage open-repo config edit [opts]

Aliases: e

Edit the config file in a text editor.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Print the version.

Each option can also be set by an environment variable: --debug by OPEN_REPO_DEBUG.
```

### `open-repo config path`

```text
Usage open-repo config path [opts]

Aliases: p

Print the path of the config file.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Print the version.

Each option can also be set by an environment variable: --debug by OPEN_REPO_DEBUG.
```

### `open-repo config check`

```text
Usage open-repo config check [opts]

Aliases: c

List every mistake of the config file, and the commands that each stops.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Print the version.

Each option can also be set by an environment variable: --debug by OPEN_REPO_DEBUG.
```

### `open-repo config history`

```text
Usage open-repo config history [opts]

Aliases: h

Print where the copies of earlier configs are, and the newest of them.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Print the version.

Each option can also be set by an environment variable: --debug by OPEN_REPO_DEBUG.
```

### `open-repo config restore`

```text
Usage open-repo config restore [opts] <file>

Aliases: r

Replace the config with a file, such as a copy in the history. The current one is kept as a copy.

Arguments
  <file>         The path of the file, or the name of a copy in the history.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Print the version.
  -y, --yes      Do not ask before replacing the config. (negate: --no-yes)

Each option can also be set by an environment variable: --yes by OPEN_REPO_CONFIG_RESTORE_YES.
```

### `open-repo config reset`

```text
Usage open-repo config reset [opts]

Aliases: R

Reset the config to the defaults. The current one is kept as a copy.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Print the version.
  -y, --yes      Do not ask before resetting the config. (negate: --no-yes)

Each option can also be set by an environment variable: --yes by OPEN_REPO_CONFIG_RESET_YES.
```

### `open-repo config defaults`

```text
Usage open-repo config defaults [opts]

Aliases: d

Print the default that each option has now, in the form of the config.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Print the version.

Each option can also be set by an environment variable: --debug by OPEN_REPO_DEBUG.
```

### `open-repo completion`

```text
Usage open-repo completion [cmd] [opts]

Have Tab complete open-repo in PowerShell or bash.

Options
  -D, --debug               Show the stack trace of an error. (negate: --no-debug)
  -h, --help                Display help information
  -v, --version             Print the version.

Commands
  install [opts] <shell>    Add the line to the profile, after asking.
  print [opts] <shell>      Print what the line in the profile loads.
  uninstall [opts] <shell>  Take the line out of the profile, after asking.

Each option can also be set by an environment variable: --debug by OPEN_REPO_DEBUG.
```

### `open-repo completion print`

```text
Usage open-repo completion print [opts] <shell>

Print what the line in the profile loads.

open-repo completion install <shell> puts this line into the profile:

bash, ~/.bashrc:
command -v open-repo >/dev/null && eval "$(open-repo completion print bash)"

PowerShell, $PROFILE:
if (Get-Command open-repo -ErrorAction SilentlyContinue) { open-repo completion print powershell | Out-String | Invoke-Expression }

Arguments
  <shell>        The shell. (choices: bash, powershell)

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Print the version.

Each option can also be set by an environment variable: --debug by OPEN_REPO_DEBUG.
```

### `open-repo completion install`

```text
Usage open-repo completion install [opts] <shell>

Add the line to the profile, after asking.

Arguments
  <shell>               The shell. (choices: bash, powershell)

Options
  -D, --debug           Show the stack trace of an error. (negate: --no-debug)
  -h, --help            Display help information
      --profile <file>  The profile, when it is not the default one.
  -v, --version         Print the version.
  -y, --yes             Add it without asking. (negate: --no-yes)

Each option can also be set by an environment variable: --debug by OPEN_REPO_DEBUG.
```

### `open-repo completion uninstall`

```text
Usage open-repo completion uninstall [opts] <shell>

Take the line out of the profile, after asking.

Arguments
  <shell>               The shell. (choices: bash, powershell)

Options
  -D, --debug           Show the stack trace of an error. (negate: --no-debug)
  -h, --help            Display help information
      --profile <file>  The profile, when it is not the default one.
  -v, --version         Print the version.
  -y, --yes             Take it out without asking. (negate: --no-yes)

Each option can also be set by an environment variable: --debug by OPEN_REPO_DEBUG.
```

<!-- COMMANDS_END -->
