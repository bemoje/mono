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
bfind -g 'src/**/*.ts' '!*.test.*' # files whose path the glob is of, and no test by its name
bfind src -e ts tsx json           # files with the extension .ts, .tsx or .json
bfind -g '*.test.ts' '!e2e/'       # files of that name, and none below a directory e2e
bfind src '!test'                  # paths with 'src' in them, and no 'test'
bfind -r '^src/[^/]+[.]ts$'        # files whose path the regex matches
bfind src -t foo '!bar'            # ... with 'foo' in the content, and no 'bar'
bfind src -t foo -n                # ... each path with the line and column of 'foo': src/a.ts:250:15
bfind -c ~ report                  # search your home directory, not the current one
bfind src -a                       # ... with every path absolute
bfind src -t foo -n --open code    # open the files found in VS Code, at 'foo'
bfind report.pdf --open            # ... with the app of the OS for its type
bfind src --clip paths             # copy the paths to the clipboard
bfind -t foo -p docs               # with the options of the preset docs of the config
bfind -e ts -s ts                  # save '--ext .ts' as the preset ts, without searching
bfind presets set docs docs -e md  # save those words as the preset docs
bfind presets                      # list the presets; bfind presets remove docs removes one
bfind config edit                  # edit the config file: defaults of the options, and presets
bfind config defaults              # print the default of every option, to paste into it
bfind config check                 # list every mistake of it, and the commands that each stops
bfind config history               # where the copies of earlier configs are: bfind config restore <file> goes back to one
bfind shell install bash           # have Tab complete bfind in bash (or powershell), and the prompt in its history
bfind index                        # build the index anew now, without waiting for a search to do it
bfind index --ignore tmp/          # ... and leave out directories named tmp too
bfind index -p nightly             # ... with the options of the preset nightly of bfind index
```

## Options

A word without an option before it is a literal: a text that the path of a file has, below the directory searched. `bfind foo bar` finds the paths with both. Nothing in a literal is a wildcard: `bfind '*.ts'` looks for those four characters. With `!` before it, a path must not have it (`'!test'`, quoted for bash). An absolute one is the start of the whole path. A first word that names a command is that command: `bfind index` builds the index, and `bfind search index` searches for the word. So too `config`, `presets`, `shell` and `completion`.

A long flag is read only as it is written here: `--line-numbers`, not `--lineNumbers`. What bfind writes to be read later has the literals first and names each option by its long flag, also where you typed the short one: the `This search` line of `?`, a preset that it saves, the history of your shell and the command of `--clip command`.

The later option wins, also over a preset, but the lists (`-g`, `-r`, `-e`, `-t`) only grow. `--no-<long>` turns off a flag, `--open`, `--clip` or `--cwd`, also what a preset or a default turns on: `--no-line-numbers`, `--no-open`. Every other option that takes a value cannot be negated.

- **Globs** (`-g, --glob`): each must match, and is read as [a glob of `--ignore`](#what-is-ignored), below the directory searched: `*.test.ts` is a name, `src/**` a path, `docs/` the files below a directory of that name. One without wildcards is that name or path exactly. With `!` before it, it must not match. One with `|` matches when any part does (`'*.ts|*.mjs'`). A `[` in a path is written `[[]`.
- **Regexes of the path** (`-r, --regex`): each must match the path below the directory searched, with forward slashes. With `!` before it, it must not.
- **Regexes of the content** (`-t, --content-regex`): each must match. `/export\s+class/i` has flags; in Git Bash, which makes a word that starts with `/` a path, `'\/export\s+class/i'`. `^` and `$` are the ends of a line, and `\s` is a space. With `!` before it, the files it matches are left out (`-t foo '!bar'`), and `\!==` searches for `!==`. A file in which a regex takes longer than 200 ms is skipped, and counted.
- **Other:** `-e` takes extensions, with or without the dot, and keeps each with it: `ts` is `.ts`, and `!json`, which leaves them out, is `!.json`. A value that starts with a dash is written as `--content-regex=--foo`, and a literal after `--`.
- **Paths** below the current working directory are relative to it, any other one is absolute, and none has `..`. `-a` shows every one absolute. Where nothing is indexed in the directory searched, as outside the `rootdirs` of the index, bfind says so.
- **Case:** `--case-insensitive`, on by default on Windows, ignores it in the literals, `-g` and `-r`. `-e` ignores it either way.
- **Limits:** `--content-search-max-size-mb <n>` (1) leaves the content of larger files unsearched. `--max-prompt-results <n>`, a whole number, limits the results the prompt shows, zero (the default) for all.
- **`-n`** puts the place of the first match of the first `-t` term that is not negated after each path, as `path:line:column`: both count from 1, the column as VS Code takes it (a tab is one, an emoji two). Without `-t` it does nothing.

## Actions

- `--open [launch]` opens each file with the app of the OS for its type (3 at most), or with the launch command (`code`, `"code -n"`; 25 at most). `--clip` copies to the clipboard of the system.
- The word after `--open` is the launch command: `bfind --open src` starts `src`. It is cut at spaces and started without a shell, once a file, and not waited for. `code` opens at the line and column when there is one.
- Without the prompt, the actions are done with all the files found. Without any, their paths are printed. With more files than `--open` takes, nothing is done. The exit code is 1 when nothing is found, and nothing is done then.
- In the prompt, `Enter` does the actions with the files selected. Without any, it asks what to do with them, as `Ctrl + O` always does.

## Defaults

The default of any option of any command is set in the config file (`bfind config edit`), by the command as it is typed, then the option by its name in camelCase. `bfind config defaults` prints those that hold now.

A command takes the options it inherits too, as `debug` of `bfind`: `"bfind index": { "debug": true }` holds for `bfind index` alone. The nearest command wins, and what it sets holds on the commands below it until one of them sets it again.

```json
{
  "defaults": {
    "bfind search": { "lineNumbers": true, "clip": "command" },
    "bfind index": {
      "rootdirs": ["C:/Users/me", "D:/work"],
      "ignore": [".git/", "node_modules/", "tmp/", "*.min.js"]
    }
  }
}
```

The command line comes first, then the [variables](#environment-variables), then the config, then bfind. A list in the config replaces that of bfind.

`ignore` and `ignoreRegex` of `bfind index` add to those of bfind, and the config holds them whole: add a line to ignore more, delete one to ignore less, and `[]` stays empty. bfind writes each list that the config does not have, with its own, when it writes the config anyway (made new, `config reset`, a command that runs by it) and before `config edit` opens it. What a later version of bfind ignores besides does not reach a list that is written.

A mistake in the config stops only what it concerns, with an error that names the entry: a wrong default of `bfind search` or a preset that is no text stops the search, and one of `bfind index`, as a wrong default or preset of it, stops the build, while a search goes on with the index there is. One of `bfind`, as `debug`, stops what has options of its own below it. A file that is no JSON stops every command that has options. `bfind config`, `--help` and `--version` always run. `bfind config check` lists every mistake and what each stops, writes nothing, and exits with 1 when there is one. A preset that cannot be read stops every search, and one with a number that a search refuses stops what names it. A number that a search refuses, as `"maxPromptResults": -1`, is a mistake of the config.

## Environment variables

Every option that the config can set has a variable too: `BFIND_`, the command that declares the option, and its long name, in upper case with `_`: `BFIND_DEBUG`, `BFIND_SEARCH_LINE_NUMBERS`, `BFIND_INDEX_IGNORE_REGEX`. `--presets` has one of each command that takes presets: `BFIND_SEARCH_PRESETS`, `BFIND_INDEX_PRESETS`.

- A flag is on for `true`, `t`, `yes`, `y` and `1`, in any case, and off for anything else.
- A comma always parts a list, so a glob with one, as `{.,}cache`, is for the config or the command line.
- `BFIND_INDEX_IGNORE` and `BFIND_INDEX_IGNORE_REGEX` add to those of the config, or else to those of bfind.
- A root directory in `BFIND_INDEX_ROOTDIRS` is absolute, as one in the config.
- The help says `from environment`, never the value.
- An error about a value of a variable says `from environment`, as `Invalid option value --max-prompt-results <n> from environment: ...`.

## The index

`bfind index` builds it, and has the options of what is indexed ([`bfind index`](#bfind-index)).

- A root directory in the config is absolute, on Windows with its drive, as a search in any directory builds the index by it: one that is not is an error. One after `--rootdirs` may be relative to the current directory, and is kept absolute.
- `--rootdirs` replaces the default, your home directory. What is given to `--ignore` or `--ignore-regex` adds to its default ([what is ignored](#what-is-ignored)).
- The index keeps the options given, those of the presets that are named too: a search that builds it anew uses them. `bfind index` without them builds with the defaults again.
- It is out of date when it is older than the `--reindex-after-minutes <n>` of the search (10; zero: at every search; in the prompt, a preset can say it), when a default of `bfind index`, as the config, a variable or a preset of the default of `--presets` says it, is no longer what it was when it was built, or when an earlier version of bfind built it that finds files otherwise. The search uses it until the new one is built, and goes on with it when that fails.
- Every file is indexed by each path it has, as the names of a hard link. A symbolic link or a junction to a directory is not followed: what it leads to is indexed only when it is below a root directory itself. A volume mounted in a directory is walked as any other, also by a junction to a path that names the volume (`\\?\Volume{...}`), so what is mounted twice is indexed twice, but not one that is mounted inside itself.
- A directory that cannot be read is left out, and the build goes on: `--print-scan-errors` names it.
- The files are listed by how deep they are, then by directory and name.
- A config of an earlier version is moved to this shape when a command runs, never by the help or the version, and kept in the history. A preset and the `defaultPreset` of before find what they found: `-f` becomes literals, or `-g` where it had a wildcard, `-b` becomes `-g` and `--text` `--content-regex`. A default holds no literal, so there each is a glob. Its ignore lists become `ignore` and `ignoreRegex`. Where one cannot be moved so that it ignores what it did, as a regex of directory names, a `!` that meant all but its pattern or a set as `[!a]` in a list of files, `bfind config check` says why, and `bfind index` does not build until it is written anew.

### What is ignored

`--ignore` takes globs of files and directories. Their slashes say what each is of, as in a `.gitignore`:

| Written                            | It is of                              |
| ---------------------------------- | ------------------------------------- |
| `*.min.js`, `README.md`            | the name, at any depth                |
| `.claude/worktrees`, `src/**/*.ts` | a path found below any directory      |
| `C:/ProgramData`, `?:/Recovery`    | the whole path: an absolute one       |
| `node_modules/`                    | a directory: with a trailing `/`      |
| `!glob`                            | what is taken out again, in any order |

A backslash is a slash, and a glob without wildcards is that name or path exactly. There is no form for files alone: `name` beside `!name/` says it. A `!glob` takes out of all that is ignored, so a wide one, as `!*/`, also brings back `node_modules/` and every other ignored directory.

`--ignore-regex` takes regexes of the whole path with forward slashes, where that of a directory ends in `/`: `/$` is a directory, `[.]json$` a file. `!regex` takes out again.

An ignored directory is not walked, so no `!` brings back what is below it. Both match the case as the platform does: in any case on Windows alone. `--print-scan-ignored` names each path left out with what ignored it.

## Presets

A preset is options with their values, saved by name in the config file, and named by `-p <names...>`. It is read where it is named, as if its words were typed there:

```json
{
  "presets": {
    "bfind search": { "ts": "--ext .ts .tsx --line-numbers", "docs": "docs --presets ts --ext .md" }
  },
  "defaults": { "bfind search": { "presets": ["ts"] } }
}
```

`presets` of `bfind search` in `defaults` names those that a search starts from when none is named.

Presets are kept by command: every command that has options of its own takes them, as `bfind index -p nightly`, but not `bfind config`. A command has its own and those of `bfind`, of one name its own. A config with one list of presets, as before, is moved when a command runs: they are those of `bfind search`.

- `-p` takes every word up to the next option, so write it last: `bfind foo -p docs`, not `bfind -p docs foo`.
- A preset may name others with `-p`, but not itself, also through them. It holds what is typed on its command line: options with their values, and literals.
- A preset or a default may hold `--open`, which starts any program it names: read one that is not yours before you use it.
- `-s, --save-preset <name>` saves the options of the command line under its command, and runs nothing: `bfind index --ignore tmp/ --save-preset nightly`.
- `bfind presets set <name> <words...>` saves the words as your shell reads them, with no JSON to write by hand. `bfind presets` lists them by command. `set` and `remove` are of the search; `-c index` says another command: `bfind presets set -c index nightly --no-rootdirs-include-path`.
- A preset, the text of the prompt and the history are each one line, cut into words at whitespace. A word that starts with `'` or `"` runs to the next same quote that is followed by whitespace or the end of the line, and has all between them as it is; a quote elsewhere is a character like any other, and a backslash is never special. In `config.json`, which is JSON, each backslash is written twice:

```text
--content-regex '/(\s+\*+|\s*[/][/])\s+[^\n]*\b([/a-z0-9-]+[.])[a-z]{2,4}\b/i'
--glob '!*.{test,spec}.ts'
```

A preset of the search that cannot be read (a quote that nothing closes, an option that a search does not have, a control character) fails every search, and says what to write. So does a number that its option does not take, which is not saved.

## The prompt

What is typed is read as the command line is, but an option is only a word of its own (`-t`) or one with its value (`--content-regex=foo`): `-tname` is a literal. `?` typed last shows the help of the options, with what each preset holds. Its first line, `This search`, is the command line that searches as what is typed does, with the presets read in and nothing said twice. While `presets` has a default, the names typed stay in it. Page up and down go through what was searched before; a search with an option that is gone is left out of it.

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

`bfind shell powershell` and `bfind shell bash` run with any config but one with a mistake in `defaults` under their own name, so a broken one prints nothing in a new terminal. The line starts bfind once for each new terminal, and Tab once more each time. To remove it all, remove the line.

### Completion

Tab completes the commands, the long flags and the values that have choices, as the names of the presets after `-p`. In PowerShell its menu also shows the short flag and the description of each. It writes no file and reads no index. Where there is nothing of bfind to offer, it completes the files. In Windows PowerShell 5.1, type at least one letter of a flag: it asks nothing for `-` or `--` alone.

### History

Type `-e .txt` in the prompt of `bfind -i`, and up-arrow in the shell gives `bfind -i`. With the line it gives `bfind --interactive --ext .txt`: `bfind` is then a function that runs the program and adds the search to the history.

- A search with a line break or another control character in it is not added, nor in PowerShell one with a word that is `~` or starts with `~/`, or, where `bfind` is a `.cmd` and no `.ps1`, one with any of `&|<>^%"()`.
- In PowerShell on Linux and macOS, `bfind` gets a wildcard as it is typed, also without quotes.
- In PowerShell, `$LASTEXITCODE` is that of bfind, but `$?`, `&&` and `||` see a function that succeeded.

## Commands

<!-- COMMANDS_START generated, overwritten -->

### `bfind`

```text
Usage bfind [cmd] [opts] [literal...]

Fast search of file paths and contents, printed or in an interactive prompt.

The paths of the files are indexed, not their contents: those are searched as they are read.
A search keeps the index up to date: it builds it anew in the background when it is outdated.
What is indexed and ignored is said by the options of bfind index. Their defaults, as those of any option,
are set in the config file: bfind config edit.

Search files: a word without an option is a text of the path. With -i, in a prompt that searches as you type.

Literals, the words with no option before them: the path has each of them.
Nothing in one is a wildcard. !text excludes, quoted in bash.
Globs (-g), each of which must match: *.ts is a name, src/** a path, docs/ a
directory. a|b is either. Regexes (-r) of the path, each of which must match.

-e: with or without the dot: ts tsx .json. !json excludes.
-c: search this directory. Without it, the cwd is searched.
Paths are relative to the cwd, and absolute outside it: all with -a.

Content regexes (-t), each of which must match. !foo: no file that has foo.
A plain one matches the case. /regex/flags has flags: /x/i ignores case,
typed \/x/i in Git Bash. ^ and $ are the ends of a line; \s for a space.
-n: path:line:column, of the first match of the first -t term.

Without -i, a path a line, for a pipe. Exit code 1 when none is found.
--open, --pipe and --clip say what is done with the files found; --clip
alone copies the paths. A later option wins, also over a preset, but a list
only grows. --no-<long> turns off a flag, --open, --clip or --cwd, also what
a default or a preset turned on.

Defaults of the options: bfind config edit. bfind config defaults prints them.

Presets of the config are named by -p, which takes every word after it: write
it last.

bfind shell: have Tab complete bfind in your shell, and what you type in the prompt
in its history.

Arguments
  [literal...]                           Texts that the path has, below the directory searched. !text excludes.

Options
  -D, --debug                            Show the stack trace of an error. (negate: --no-debug)
  -h, --help                             Display help information
  -l, --last                             Start with the last search. (negate: --no-last)
  -p, --presets <names...>               Presets of the config: their options are read where they are named.
      --reindex-after-minutes <n>        Build an index older than this anew, in the background. Zero: at every search.
                                         (default: 10)
  -s, --save-preset <name>               Save the command line as a preset, and run nothing.
  -v, --version                          Display semver version

Filepath Options
  -c, --cwd [dir]                        Search from a different root directory. (negate: --no-cwd)
      --case-insensitive                 Ignore the case in the literals, the globs and the regexes of the path.
                                         (default: true on Windows, negate: --no-case-insensitive)
  -e, --ext [exts...]                    Extname globs. !ext excludes.
  -g, --glob [globs...]                  Globs of that path: a name, or with a / a path. !glob excludes.
  -r, --regex [regexes...]               Regexes of that path, with forward slashes. !regex excludes.

Content Options
      --content-search-max-size-mb <n>   Do not search the content of a larger file. (default: 1)
  -n, --line-numbers                     Add :line:column of the first -t match. (negate: --no-line-numbers)
  -t, --content-regex [regexes...]       Content regexes. !regex excludes.

Output Options
  -a, --absolute                         Output absolute paths. (negate: --no-absolute)
      --clip [paths|command]             Copy the paths, as when given alone, or the command of the search. (choices:
                                         paths, command, negate: --no-clip)
  -i, --interactive                      Search in the prompt. (negate: --no-interactive)
      --max-prompt-results <n>           Limit the results that the prompt shows. Zero: all. (default: 0)
      --open [launch]                    Open file with `<launch> file` command or omit to let OS choose app. (negate:
                                         --no-open)
      --pipe                             Print the paths. (negate: --no-pipe)

Commands
  i    | index [opts]                    Build the search index anew, now: scan the root directories. A search does so
                                         by itself.
       | shell [opts]                    Have PowerShell or bash complete bfind, and keep a search of the prompt in its
                                         history.
       |   powershell [opts]             Print what the line in the profile of PowerShell loads.
       |   bash [opts]                   Print what the line in the profile of bash loads.
       |   install [opts] <shell>        Add the line to the profile of the shell, after asking.
  c    | config [opts]                   The config file: edit it, see where it is, go back to an earlier one.
  c e  |   edit [opts]                   Edit the config file in a text editor.
  c p  |   path [opts]                   Print the path of the config file.
  c c  |   check [opts]                  List every mistake of the config file, and the commands that each stops.
  c h  |   history [opts]                Print where the copies of earlier configs are, and the newest of them.
  c r  |   restore [opts] <file>         Replace the config with a file, such as a copy in the history. The current one
                                         is kept as a copy.
  c R  |   reset [opts]                  Reset the config to the defaults. The current one is kept as a copy.
  c d  |   defaults [opts]               Print the defaults of the options that hold now, as the config writes them.
  c ps |   paths [opts]                  Print what is in the directory of the config file: what each is, its size and
                                         when it changed.
  p    | presets [opts]                  The presets: list, set or remove them.
  p s  |   set [opts] <name> <words...>  Save options as a preset, in place of one of that name.
  p r  |   remove [opts] <name>          Remove a preset.
       | completion [opts]               Have Tab complete bfind in PowerShell or bash.
       |   powershell [opts]             Print the script that completes bfind in PowerShell.
       |   bash [opts]                   Print the script that completes bfind in bash.

Examples
  bfind src index.ts                        Both words anywhere in the path.
  bfind -g 'src/**/*.ts'                    A glob of a path.
  bfind src '!test'                         No 'test' in the path.
  bfind -t useEffect '/usememo/i'           Both in the content; /i: any case.
  bfind -i                                  Search in the prompt.
  bfind -t foo -n --open code               Open the files in VS Code at foo.
  bfind -t foo -p docs                      With the options of preset docs.
  bfind -g '*.test.ts' --save-preset tests  Save it as preset tests.

An option has an environment variable too: --absolute is BFIND_SEARCH_ABSOLUTE.
```

### `bfind index`

```text
Usage bfind index [opts]

Aliases: i

Build the search index anew, now: scan the root directories. A search does so by itself.

What --ignore or --ignore-regex is of is left out, and a directory left out is
not walked. Their values add to the default, and !pattern says that what it is
of is not ignored after all.

The index keeps the options given: a search that builds it anew uses them.
Without them, the defaults again.

Defaults: bfind config edit, as "defaults": { "bfind index": ... }. A list
there replaces that of bfind.

Options
  -c, --counts                     Also print how many files there are of each extension. Takes longer. (negate:
                                   --no-counts)
  -D, --debug                      Show the stack trace of an error. (negate: --no-debug)
  -h, --help                       Display help information
  -J, --json                       Print what it did as JSON, and nothing else to stdout: how far it is goes to stderr.
                                   (negate: --no-json)
  -p, --presets <names...>         Presets of the config: their options are read where they are named.
  -s, --save-preset <name>         Save the command line as a preset, and run nothing.
  -v, --version                    Display semver version

Scan Options
      --print-scan-errors          Tell of files and directories that cannot be read, as by lack of rights. (negate:
                                   --no-print-scan-errors)
      --print-scan-ignored         Tell of the files and directories that are ignored. (negate: --no-print-scan-ignored)
      --rootdirs [globs...]        The directories to index, as globs: a path is one too, unless its name has glob
                                   syntax, as `[1]`. (default: your home directory)
      --rootdirs-include-path      Also the files directly in the directories of PATH, not those below them. (default:
                                   true, negate: --no-rootdirs-include-path)

Ignore Options
      --ignore [globs...]          Globs of files and directories, as in a .gitignore: a name, a path (a/b) or an
                                   absolute one. With a trailing /, directories only. (default:
                                   [.git/,node_modules/,{.,}coverage/,{.,}cache/,{.,}dist/,AppData/,Application Data/],
                                   on Windows also [?:/$Recycle.Bin/,?:/ProgramData/,?:/System Volume
                                   Information/,?:/Recovery/], adds to the default)
      --ignore-regex [regexes...]  Regexes of whole paths, with forward slashes: that of a directory ends in /. (adds to
                                   the default)

An option has an environment variable too: --counts is BFIND_INDEX_COUNTS.
```

### `bfind shell`

```text
Usage bfind shell [cmd] [opts]

Have PowerShell or bash complete bfind, and keep a search of the prompt in its history.

Tab completes the commands, the flags and their values, as the names of presets.

A search typed in the prompt is a command of the history of your shell: up-arrow
gives bfind --interactive --ext .txt, not bfind -i. The profile of the shell
has a line for it.

PowerShell:
if (Get-Command bfind -ErrorAction SilentlyContinue) { bfind shell powershell | Out-String | Invoke-Expression }

bash:
command -v bfind >/dev/null && eval "$(bfind shell bash)"

bfind shell install <powershell|bash> adds it.

Options
  -D, --debug             Show the stack trace of an error. (negate: --no-debug)
  -h, --help              Display help information
  -v, --version           Display semver version

Commands
  powershell [opts]       Print what the line in the profile of PowerShell loads.
  bash [opts]             Print what the line in the profile of bash loads.
  install [opts] <shell>  Add the line to the profile of the shell, after asking.

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind shell powershell`

```text
Usage bfind shell powershell [opts]

Print what the line in the profile of PowerShell loads.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind shell bash`

```text
Usage bfind shell bash [opts]

Print what the line in the profile of bash loads.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind shell install`

```text
Usage bfind shell install [opts] <shell>

Add the line to the profile of the shell, after asking.

Arguments
  <shell>                   The shell. (choices: powershell, bash)

Options
  -D, --debug               Show the stack trace of an error. (negate: --no-debug)
  -h, --help                Display help information
  -p, --presets <names...>  Presets of the config: their options are read where they are named.
      --profile <file>      The profile, when it is not the default one.
  -s, --save-preset <name>  Save the command line as a preset, and run nothing.
  -v, --version             Display semver version
  -y, --yes                 Add it without asking. (negate: --no-yes)

An option has an environment variable too: --profile is BFIND_SHELL_INSTALL_PROFILE.
```

### `bfind config`

```text
Usage bfind config [cmd] [opts]

Aliases: c

The config file: edit it, see where it is, go back to an earlier one.

Options
  -D, --debug                 Show the stack trace of an error. (negate: --no-debug)
  -h, --help                  Display help information
  -v, --version               Display semver version

Commands
  e  | edit [opts]            Edit the config file in a text editor.
  p  | path [opts]            Print the path of the config file.
  c  | check [opts]           List every mistake of the config file, and the commands that each stops.
  h  | history [opts]         Print where the copies of earlier configs are, and the newest of them.
  r  | restore [opts] <file>  Replace the config with a file, such as a copy in the history. The current one is kept as
                              a copy.
  R  | reset [opts]           Reset the config to the defaults. The current one is kept as a copy.
  d  | defaults [opts]        Print the defaults of the options that hold now, as the config writes them.
  ps | paths [opts]           Print what is in the directory of the config file: what each is, its size and when it
                              changed.

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind config edit`

```text
Usage bfind config edit [opts]

Aliases: e

Edit the config file in a text editor.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind config path`

```text
Usage bfind config path [opts]

Aliases: p

Print the path of the config file.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind config check`

```text
Usage bfind config check [opts]

Aliases: c

List every mistake of the config file, and the commands that each stops.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind config history`

```text
Usage bfind config history [opts]

Aliases: h

Print where the copies of earlier configs are, and the newest of them.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind config restore`

```text
Usage bfind config restore [opts] <file>

Aliases: r

Replace the config with a file, such as a copy in the history. The current one is kept as a copy.

Arguments
  <file>         The path of the file, or the name of a copy in the history.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version
  -y, --yes      Do not ask before replacing the config. (negate: --no-yes)

An option has an environment variable too: --yes is BFIND_CONFIG_RESTORE_YES.
```

### `bfind config reset`

```text
Usage bfind config reset [opts]

Aliases: R

Reset the config to the defaults. The current one is kept as a copy.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version
  -y, --yes      Do not ask before resetting the config. (negate: --no-yes)

An option has an environment variable too: --yes is BFIND_CONFIG_RESET_YES.
```

### `bfind config defaults`

```text
Usage bfind config defaults [opts]

Aliases: d

Print the defaults of the options that hold now, as the config writes them.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind config paths`

```text
Usage bfind config paths [opts]

Aliases: ps

Print what is in the directory of the config file: what each is, its size and when it changed.

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind presets`

```text
Usage bfind presets [cmd] [opts]

Aliases: p

The presets: list, set or remove them.

Options
  -D, --debug                       Show the stack trace of an error. (negate: --no-debug)
  -h, --help                        Display help information
  -v, --version                     Display semver version

Commands
  s | set [opts] <name> <words...>  Save options as a preset, in place of one of that name.
  r | remove [opts] <name>          Remove a preset.

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind presets set`

```text
Usage bfind presets set [opts] <name> <words...>

Aliases: s

Save options as a preset, in place of one of that name.

Arguments
  <name>                    What it is named by, after -p.
  <words...>                Options and their values, as they are typed.

Options
  -c, --command <names...>  The command, by its names below the root, or the root by its own. Left out: the default
                            command, else the root.
  -D, --debug               Show the stack trace of an error. (negate: --no-debug)
  -h, --help                Display help information
  -v, --version             Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind presets remove`

```text
Usage bfind presets remove [opts] <name>

Aliases: r

Remove a preset.

Arguments
  <name>                    The name of the preset.

Options
  -c, --command <names...>  The command, by its names below the root, or the root by its own. Left out: the default
                            command, else the root.
  -D, --debug               Show the stack trace of an error. (negate: --no-debug)
  -h, --help                Display help information
  -v, --version             Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind completion`

```text
Usage bfind completion [cmd] [opts]

Have Tab complete bfind in PowerShell or bash.

Options
  -D, --debug        Show the stack trace of an error. (negate: --no-debug)
  -h, --help         Display help information
  -v, --version      Display semver version

Commands
  powershell [opts]  Print the script that completes bfind in PowerShell.
  bash [opts]        Print the script that completes bfind in bash.

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind completion powershell`

```text
Usage bfind completion powershell [opts]

Print the script that completes bfind in PowerShell.

Add this line to $PROFILE:

if (Get-Command bfind -ErrorAction SilentlyContinue) { bfind completion powershell | Out-String | Invoke-Expression }

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

### `bfind completion bash`

```text
Usage bfind completion bash [opts]

Print the script that completes bfind in bash.

Add this line to ~/.bashrc:

command -v bfind >/dev/null && eval "$(bfind completion bash)"

Options
  -D, --debug    Show the stack trace of an error. (negate: --no-debug)
  -h, --help     Display help information
  -v, --version  Display semver version

An option has an environment variable too: --debug is BFIND_DEBUG.
```

<!-- COMMANDS_END -->
