# @bemoje/bfind

Fast (instantaneous) file search anywhere in your system, by an index of the paths of the files.

- A search covers the current working directory; `-c <dir>` names another, as your home directory or a drive.
- A search prints the paths it finds, a line each. `-i` searches in a prompt that searches as you type: it starts at the top of the terminal, with what was there in the scrollback.
- Only the paths are indexed. The contents of the files are searched as they are read (`-t`, by regexes).
- The index looks after itself: a search builds it anew in the background when it is older than `reindexAfterMinutes` of the config, and searches the new one when it is done.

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
bfind presets default --interactive    # always search in the prompt
bfind presets                      # list the presets; bfind presets remove docs removes one
bfind config edit                  # edit the config file: what is indexed, ignored, and how many results are shown
bfind config history               # where the copies of earlier configs are: bfind config restore <file> goes back to one
bfind shell install bash           # have what you type in the prompt in the history of bash (or powershell)
bfind index                        # build the index anew now, without waiting for a search to do it
```

## Options

A word without an option before it is a glob of the path, as after `-f`: `bfind foo bar` is `bfind -f foo bar`. A long flag is read only as it is written here: `--line-numbers`, not `--lineNumbers`. What bfind writes to be read later names each option by its long flag, also where you typed the short one, and so has such words after `--filepath`: the `This search` line of `?`, a preset that it saves, the history of your shell and the command of `--clip command`. A first word that names a command is that command: `bfind index` builds the index, and `bfind -f index` searches for it.

The later option wins, and `--no-<long>` undoes what is given before it, also by a preset: `--no-cwd`, `--no-open`, `--no-line-numbers`. `--no-ext ts` takes `ts` out of the extensions and `--no-ext` all of them, and so for `-f`, `-b` and `-t`. A value is compared as it is written, an extension with its dot: `--no-text '\/x/i'` does not undo a `/x/i`.

- **Globs** (`-f`, `-b` for the name of the file alone): each must match. One without wildcards is found anywhere; one with them (`src/*.ts`) must match the path to its end, at any depth unless it is absolute. With `!` before it, it must not match (`'!test'`, quoted for bash). One with `|` matches when any part does (`'.ts|.mjs'`). A `[` in a path is written `[[]`. They are matched in the part of a path below the directory searched; an absolute one in all of it.
- **Regexes of the content** (`-t`): each must match. `/export\s+class/i` has flags; in Git Bash, which makes a word that starts with `/` a path, `'\/export\s+class/i'`. `^` and `$` are the ends of a line, and `\s` is a space. With `!` before it, the files it matches are left out (`-t foo '!bar'`), and `\!==` searches for `!==`. A file in which a regex takes longer than 200 ms is skipped, and counted.
- **Other:** `-e` takes extensions, with or without the dot, and keeps each with it: `ts` is `.ts`, and `!json`, which leaves them out, is `!.json`. A value that starts with a dash is written as `--text=--foo`.
- **Paths** below the current working directory are relative to it, any other one is absolute, and none has `..`. `-a` shows every one absolute. Where nothing is indexed in the directory searched, as outside `rootdirs` of the config, bfind says so.
- **`-n`** puts the place of the first match of the first `-t` term that is not negated after each path, as `path:line:column`: both count from 1, the column as VS Code takes it (a tab is one, an emoji two). Without `-t` it does nothing.

## Actions

| Option                    | Does                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `--open [launch]`         | Opens each file with the app of the OS for its type (3 at most), or with the launch command (`code`, `"code -n"`; 25 at most). |
| `--pipe`                  | Prints the paths.                                                                                                              |
| `--clip <paths\|command>` | Copies the paths, or the command of the search, to the clipboard.                                                              |

- The word after `--open` is the launch command: `bfind --open src` starts `src`. It is cut at spaces and started without a shell, once a file, and not waited for. `code` opens at the line and column when there is one.
- Without the prompt, the actions are done with all the files found. Without any, their paths are printed. With more files than `--open` takes, nothing is done. The exit code is 1 when nothing is found, and nothing is done then.
- In the prompt, `Enter` does the actions with the files selected. Without any, it asks what to do with them, as `Ctrl + O` always does.

## Presets

A preset is options with their values, saved by name in the config file, and named by `-p <names...>`. It is read where it is named, as if its words were typed there. `defaultPreset` of the config is a line that every search starts from, before all else:

```json
{
  "presets": { "ts": "--ext .ts .tsx --line-numbers", "docs": "--presets ts --no-ext .tsx --filepath docs" },
  "defaultPreset": "--clip command"
}
```

- `-p` takes every word up to the next option, so write it last: `bfind foo -p docs`, not `bfind -p docs foo`.
- A preset may name others with `-p`, but not itself, also through them. It holds only options and their values: a glob is written after `-f`.
- A preset may hold `--open`, which starts any program it names: read one that is not yours before you use it, `defaultPreset` above all.
- `-s, --save-preset <name>` saves the options of the command line, and searches nothing.
- `bfind presets set <name> <words...>` saves the words as your shell reads them, with no JSON to write by hand. `bfind presets default <words...>` sets the default preset, `--clear` empties it, and without either it prints it. `bfind presets`, the `?` help of the prompt and `bfind --help` show it.
- A preset, the text of the prompt and the history are each one line, cut into words at whitespace. A word that starts with `'` or `"` runs to the next same quote that is followed by whitespace or the end of the line, and has all between them as it is; a quote elsewhere is a character like any other, and a backslash is never special. In `config.json`, which is JSON, each backslash is written twice:

```text
--text '/(\s+\*+|\s*[/][/])\s+[^\n]*\b([/a-z0-9-]+[.])[a-z]{2,4}\b/i'
--basename '!*.{test,spec}.ts'
```

A preset that cannot be read (a quote that nothing closes, an option that a search does not have, a control character) fails when the config loads, and says what to write.

## The prompt

What is typed is read as the command line is, but an option is only a word of its own (`-t`) or one with its value (`--text=foo`): `-tname` is a glob. `?` typed last shows the help of the options, with what each preset holds. Its first line, `This search`, is the command line that searches as what is typed does, with the presets read in and nothing said twice. Page up and down go through what was searched before; a search with an option that is gone is left out of it.

## The history of your shell

Type `-e .txt` in the prompt of `bfind -i`, and up-arrow in the shell gives `bfind -i`. With one line in the profile of your shell it gives `bfind --interactive --ext .txt`. `bfind shell install <powershell|bash>` adds the line, after asking, or add it yourself:

```powershell
# $PROFILE, of PowerShell 7 or Windows PowerShell 5.1
if (Get-Command bfind -ErrorAction SilentlyContinue) { bfind shell powershell | Out-String | Invoke-Expression }
```

```bash
# ~/.bashrc
command -v bfind >/dev/null && eval "$(bfind shell bash)"
```

The line makes `bfind` a function that runs the program and then adds the search to the history. It starts bfind once for each new terminal. To remove it all, remove the line.

- A search with a line break or another control character in it is not added, nor in PowerShell one with a word that is `~` or starts with `~/`, or, where `bfind` is a `.cmd` and no `.ps1`, one with any of `&|<>^%"()`.
- In PowerShell on Linux and macOS, `bfind` gets a wildcard as it is typed, also without quotes.
- In PowerShell, `$LASTEXITCODE` is that of bfind, but `$?`, `&&` and `||` see a function that succeeded.
