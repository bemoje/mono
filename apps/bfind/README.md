# @bemoje/bfind

Fast (instantaneous) file search anywhere in your system, by an index of the paths of the files.

- A search covers the current working directory; `-c <dir>` names another, as your home directory or a drive.
- A search prints the paths it finds, a line each. `-i` searches in a prompt that searches as you type: it starts at the top of the terminal, with what was there in the scrollback.
- Only the paths are indexed. The contents of the files are searched as they are read (`-t`, by regexes).
- The index looks after itself: a search builds it anew in the background when it is out of date, and searches the new one when it is done ([The index](#the-index)).

## Installation

```sh
npm install -g @bemoje/bfind
```

## Usage

```sh
bfind                              # print the help
bfind src index.ts -t foo          # the files with 'src' and 'index.ts' in the path and 'foo' in the content
bfind -i src -t foo                # the same in the prompt, with those words typed in it
bfind src -t '^export\sclass'      # ... with a line in the content that the regex matches
bfind src -t '/usememo/i'          # ... with 'useMemo' in any case
bfind 'src/**/*.ts' '!test'        # files whose path matches the glob, and has no 'test' in it
bfind src -e ts tsx json           # files with the extension .ts, .tsx or .json
bfind -b '*.test.ts' '!e2e'        # files whose name matches the glob, and has no 'e2e' in it
bfind src -t foo '!bar'            # ... with 'foo' in the content, and no 'bar'
bfind src -t foo -n                # ... each path with the line and column of 'foo': src/a.ts:250:15
bfind -c ~ report                  # search your home directory, not the current one
bfind src -a                       # ... with every path absolute
bfind src -t foo -n --open code    # open the files found in VS Code, at 'foo'
bfind report.pdf --open            # ... with the app of the OS for its type
bfind src --clip paths             # copy the paths to the clipboard
bfind -t foo -p docs               # with the options of the preset docs of the config
bfind -e ts -s ts                  # save '--ext .ts' as the preset ts, without searching
bfind presets set docs -f docs -e md   # save those words as the preset docs
bfind presets                      # list the presets; bfind presets remove docs removes one
bfind config edit                  # edit the config file: defaults of the options, and presets
bfind config defaults              # print the default of every option, to paste into it
bfind config history               # where the copies of earlier configs are: bfind config restore <file> goes back to one
bfind shell install bash           # have Tab complete bfind in bash (or powershell), and the prompt in its history
bfind index                        # build the index anew now, without waiting for a search to do it
bfind index --ignore-dirnames-glob tmp   # ... and leave out directories named tmp too
```

## Options

A word without an option before it is a glob of the path, as after `-f`: `bfind foo bar` is `bfind -f foo bar`. A long flag is read only as it is written here: `--line-numbers`, not `--lineNumbers`. What bfind writes to be read later names each option by its long flag, also where you typed the short one, and so has such words after `--filepath`: the `This search` line of `?`, a preset that it saves, the history of your shell and the command of `--clip command`. A first word that names a command is that command: `bfind index` builds the index, and `bfind -f index` searches for it. So too `config`, `presets`, `shell` and `completion`.

The later option wins, also over a preset, but the lists (`-f`, `-b`, `-e`, `-t`) only grow. `--no-<long>` turns off a flag, `--open`, `--clip` or `--cwd`, also what a preset or a default turns on: `--no-line-numbers`, `--no-open`. Every other option that takes a value cannot be negated.

- **Globs** (`-f`, `-b` for the name of the file alone): each must match. One without wildcards is found anywhere; one with them (`src/*.ts`) must match the path to its end, at any depth unless it is absolute. With `!` before it, it must not match (`'!test'`, quoted for bash). One with `|` matches when any part does (`'.ts|.mjs'`). A `[` in a path is written `[[]`. They are matched in the part of a path below the directory searched; an absolute one in all of it.
- **Regexes of the content** (`-t`): each must match. `/export\s+class/i` has flags; in Git Bash, which makes a word that starts with `/` a path, `'\/export\s+class/i'`. `^` and `$` are the ends of a line, and `\s` is a space. With `!` before it, the files it matches are left out (`-t foo '!bar'`), and `\!==` searches for `!==`. A file in which a regex takes longer than 200 ms is skipped, and counted.
- **Other:** `-e` takes extensions, with or without the dot, and keeps each with it: `ts` is `.ts`, and `!json`, which leaves them out, is `!.json`. A value that starts with a dash is written as `--text=--foo`.
- **Paths** below the current working directory are relative to it, any other one is absolute, and none has `..`. `-a` shows every one absolute. Where nothing is indexed in the directory searched, as outside the `rootdirs` of the index, bfind says so.
- **Case:** `--case-insensitive`, on by default on Windows, ignores it in `-f` and `-b`. `-e` ignores it either way.
- **Limits:** `--content-search-max-size-mb <n>` (1) leaves the content of larger files unsearched. `--max-prompt-results <n>`, a whole number, limits the results the prompt shows, zero (the default) for all.
- **`-n`** puts the place of the first match of the first `-t` term that is not negated after each path, as `path:line:column`: both count from 1, the column as VS Code takes it (a tab is one, an emoji two). Without `-t` it does nothing.

## Actions

| Option                    | Does                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `--open [launch]`         | Opens each file with the app of the OS for its type (3 at most), or with the launch command (`code`, `"code -n"`; 25 at most). |
| `--pipe`                  | Prints the paths.                                                                                                              |
| `--clip [paths\|command]` | Copies the paths, as when given alone, or the command of the search, to the clipboard.                                         |

- The word after `--open` is the launch command: `bfind --open src` starts `src`. It is cut at spaces and started without a shell, once a file, and not waited for. `code` opens at the line and column when there is one.
- Without the prompt, the actions are done with all the files found. Without any, their paths are printed. With more files than `--open` takes, nothing is done. The exit code is 1 when nothing is found, and nothing is done then.
- In the prompt, `Enter` does the actions with the files selected. Without any, it asks what to do with them, as `Ctrl + O` always does.

## Defaults

The default of any option of any command is set in the config file (`bfind config edit`), by the command as it is typed, then the option by its name in camelCase. `bfind config defaults` prints those that hold now.

```json
{
  "defaults": {
    "bfind search": { "lineNumbers": true, "clip": "command" },
    "bfind index": {
      "rootdirs": ["C:/Users/me", "D:/work"],
      "ignoreDirnamesGlob": [".git", "node_modules", "tmp"]
    }
  }
}
```

The command line comes first, then the config, then bfind. A list in the config replaces that of bfind.

A mistake in the config stops only what it concerns, with an error that names the entry: a wrong default of `bfind search` or a preset that is no text stops the search, and one of `bfind index` stops the build, while a search goes on with the index there is. One of `bfind`, as `debug`, stops what has options of its own below it. A file that is no JSON stops every command that has options. `bfind config`, `--help` and `--version` always run.

## The index

`bfind index` builds it, and has the options of what is indexed:

| Option                                                | Says                                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------------------- |
| `--rootdirs [globs...]`                               | The directories to index, your home directory by default. Replaces the default. |
| `--rootdirs-include-path`                             | Also the files directly in the directories of `PATH`. On by default.            |
| `--ignore-dirpaths-regex`, `--ignore-dirpaths-glob`   | Directory paths to leave out.                                                   |
| `--ignore-dirnames-regex`, `--ignore-dirnames-glob`   | Directory names to leave out, as `node_modules`.                                |
| `--ignore-filepaths-regex`, `--ignore-filepaths-glob` | File paths to leave out.                                                        |
| `--ignore-filenames-regex`, `--ignore-filenames-glob` | File names to leave out.                                                        |
| `--ignore-file-extensions-regex`, `-glob`             | File extensions to leave out, without the dot.                                  |
| `--print-scan-errors`, `--print-scan-ignored`         | Tell of what cannot be read, and of what is left out.                           |

- A root directory in the config is absolute, on Windows with its drive, as a search in any directory builds the index by it: one that is not is an error. One after `--rootdirs` may be relative to the current directory, and is kept absolute.
- What is given to an ignore option adds to its default. `!pattern` says that what it matches is not ignored after all: `--ignore-dirnames-glob '!AppData'`. What is below an ignored directory stays out.
- The index keeps the options given: a search that builds it anew uses them. `bfind index` without them builds with the defaults again.
- It is out of date when it is older than the `--reindex-after-minutes <n>` of the search (10; zero: at every search; in the prompt, a preset can say it), or when a default of `bfind index` is no longer what it was when it was built.
- The ignore patterns match the case as the platform does: in any case on Windows alone. File extensions are ignored in any case.
- A config of an earlier version is moved to this shape as it loads, and kept in the history. A pattern that starts with `!` in one of its ignore lists now says what is not ignored.

## Presets

A preset is options with their values, saved by name in the config file, and named by `-p <names...>`. It is read where it is named, as if its words were typed there:

```json
{
  "presets": { "ts": "--ext .ts .tsx --line-numbers", "docs": "--presets ts --ext .md --filepath docs" },
  "defaults": { "bfind search": { "presets": ["ts"] } }
}
```

`presets` of `bfind search` in `defaults` names those that a search starts from when none is named.

- `-p` takes every word up to the next option, so write it last: `bfind foo -p docs`, not `bfind -p docs foo`.
- A preset may name others with `-p`, but not itself, also through them. It holds only options and their values: a glob is written after `-f`.
- A preset or a default may hold `--open`, which starts any program it names: read one that is not yours before you use it.
- `-s, --save-preset <name>` saves the options of the command line, and searches nothing.
- `bfind presets set <name> <words...>` saves the words as your shell reads them, with no JSON to write by hand. `bfind presets` lists them, as the `?` help of the prompt does.
- A preset, the text of the prompt and the history are each one line, cut into words at whitespace. A word that starts with `'` or `"` runs to the next same quote that is followed by whitespace or the end of the line, and has all between them as it is; a quote elsewhere is a character like any other, and a backslash is never special. In `config.json`, which is JSON, each backslash is written twice:

```text
--text '/(\s+\*+|\s*[/][/])\s+[^\n]*\b([/a-z0-9-]+[.])[a-z]{2,4}\b/i'
--basename '!*.{test,spec}.ts'
```

A preset that cannot be read (a quote that nothing closes, an option that a search does not have, a control character) fails every search, and says what to write. So does a number that its option does not take, which is not saved.

## The prompt

What is typed is read as the command line is, but an option is only a word of its own (`-t`) or one with its value (`--text=foo`): `-tname` is a glob. `?` typed last shows the help of the options, with what each preset holds. Its first line, `This search`, is the command line that searches as what is typed does, with the presets read in and nothing said twice. While `presets` has a default, the names typed stay in it. Page up and down go through what was searched before; a search with an option that is gone is left out of it.

## Your shell

With one line in the profile of your shell, Tab completes bfind, and a search typed in the prompt is in the history of the shell. `bfind shell install <powershell|bash>` adds the line, after asking, or add it yourself:

```powershell
# $PROFILE, of PowerShell 7 or Windows PowerShell 5.1
if (Get-Command bfind -ErrorAction SilentlyContinue) { bfind shell powershell | Out-String | Invoke-Expression }
```

```bash
# ~/.bashrc
command -v bfind >/dev/null && eval "$(bfind shell bash)"
```

`bfind shell powershell` and `bfind shell bash` run with any config, so a broken one prints nothing in a new terminal. The line starts bfind once for each new terminal, and Tab once more each time. To remove it all, remove the line.

### Completion

Tab completes the commands, the long flags and the values of those that have choices, as the names of the presets after `-p`. Where there is nothing of bfind to offer, it completes the files. In Windows PowerShell 5.1, type at least one letter of a flag: it asks nothing for `-` or `--` alone.

### History

Type `-e .txt` in the prompt of `bfind -i`, and up-arrow in the shell gives `bfind -i`. With the line it gives `bfind --interactive --ext .txt`: `bfind` is then a function that runs the program and adds the search to the history.

- A search with a line break or another control character in it is not added, nor in PowerShell one with a word that is `~` or starts with `~/`, or, where `bfind` is a `.cmd` and no `.ps1`, one with any of `&|<>^%"()`.
- In PowerShell on Linux and macOS, `bfind` gets a wildcard as it is typed, also without quotes.
- In PowerShell, `$LASTEXITCODE` is that of bfind, but `$?`, `&&` and `||` see a function that succeeded.
