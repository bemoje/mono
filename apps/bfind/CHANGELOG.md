# @bemoje/bfind

## 6.0.0

### Major Changes

- 5163f0a: A search prints the paths it finds: the prompt starts only with `-i, --interactive`, and `bfind` alone prints the help. To always have the prompt, set `"defaults": { "bfind search": { "interactive": true } }` by `bfind config edit`.

  - A word without an option before it is a glob: `bfind foo '*.ts'`. With `*` or `?` it is read as `-g` reads it, and without it is found anywhere in the path. `a|b` is either, there as in `-g`.
  - `-f, --filepath` is `-g, --glob`, read as in a `.gitignore` below the directory searched: a name (`*.test.ts`), with a `/` a path (`src/**`), with a trailing `/` a directory (`docs/`). One without wildcards is that name or path exactly. `-b, --basename` is gone: a glob with no `/` says the name. `-r, --regex` is new: regexes of the path below the directory searched. `-t, --text` is `-t, --content-regex`. `--case-insensitive` holds for the words without an option, the globs and the regexes of the path. Typed, each option that is gone says what to write.
  - A preset of the search and the `defaultPreset` of before are moved to find what they found. A value that cannot be is a mistake of the config that names it.
  - `--open [launch]`, `--pipe` and `--clip [paths|command]` say what is done with the files, with and without the prompt. They replace `-a, --action` and `defaultActions` of the config: a default of `--clip` of `command` has a search copy its command.
  - `-a` is `--absolute` now, and `-A` is gone.
  - A preset that bfind saves, and the command of `--clip command`, name each option by its long flag, also where the short one is typed.
  - Presets are named by `-p <names...>`, not `+name`, and may name each other.
  - `--no-<long>` turns off a flag, `--open`, `--clip` or `--cwd`, also what a preset or a default turns on, and the help says so of each: `(negate: --no-<long>)`. `-I` and `-N` are gone. Any other option that takes a value cannot be negated.

  - Presets are kept by command, and every command with options of its own and no subcommands takes them, but not `bfind config`: `bfind index --save-preset nightly` and `bfind index -p nightly`. `bfind presets` lists them by command, and `presets set` and `presets remove` are of the search unless `-c, --command <name>` says another. A search builds an index of `bfind index -p nightly` anew with what that preset held. A config with one list of presets is moved as it loads: they are those of the search.

  A preset with a word that is gone, such as an action after `-a`, fails and says what to write: edit it by `bfind config edit`. A line of the history of the prompt with such a word is left out.

  The errors and the lines of help are worded anew.

- 7091adf: A long flag is read only as it is written: `--lineNumbers` is an unknown option, also in a preset, and the error says `Did you mean --line-numbers?`.

  `--ext` keeps each extension with its dot, also after `!`: `-e ts '!json'` is `--ext .ts !.json` in the `?` help, a saved preset and the history of your shell.

- dc17161: The config sets the default of any option of any command, as `"defaults": { "bfind search": { "lineNumbers": true } }`; `bfind config defaults` prints those that hold. A command also takes the options it inherits, as `"bfind index": { "debug": true }`, which goes before what `bfind` sets. It replaces `defaultPreset` and `presets default`. Each such option has an environment variable too, as `BFIND_SEARCH_LINE_NUMBERS`, which goes before the config and after what is typed; a comma always parts a list in one. An error about a value of one says `from environment`.

  - The settings of what is indexed are options of `bfind index` now. `rootdirs` is `--include`, which adds to your home directory (to leave that out, ignore it: `--ignore C:/Users/you`), and `rootdirsIncludePATH` is `--include-PATH`, for the files directly in the directories of the PATH environment variable. Typed, `--rootdirs` and `--rootdirs-include-path` say to write those. An old config keeps the root directories it named, without your home directory added. The ten ignore lists are two: `--ignore`, globs read as in a `.gitignore` (a name, a path, an absolute path, with a trailing `/` a directory), and `--ignore-regex`, regexes of whole paths with forward slashes, where that of a directory ends in `/`. Both add to their default, and `!pattern` says that what it matches is not ignored after all. In the config each is whole, and bfind writes what it does not have with its own, to add a line to or delete one from. `--print-scan-ignored` names the glob or regex that ignored each path.
  - Nothing is ignored until you say so, also not `.git`, `node_modules` or `AppData`: a first build walks all of your home directory. Set your own in the config, such as `"defaults": { "bfind index": { "ignore": [".git/", "node_modules/"] } }`. A config and an index from an earlier version keep what they ignored.
  - The ignore lists of an old config become `ignore` and `ignoreRegex`. A file name, a file path and an extension now also ignore a directory so named. A config is not moved, and `bfind index` does not build until it is written anew, when it holds a regex of a part of a path (directory path, directory name, file name, extension), a `!pattern`, a `!(...)` or a negated set as `[!a]` in a list of file names, file paths or extensions, a `!pattern` in a directory list at the top of the config (it meant all but that, and would now mean the opposite), or a glob that would mean something else: a backslash, a relative path that starts with a wildcard, or a `!` that would now take out what another list ignores. `bfind config check` says which.
  - A search that builds the index anew uses the options that the index was built with.
  - The other settings are options of a search now, and a preset can hold them: `caseInsensitive` is `--case-insensitive`, `contentSearchMaxSizeMB` is `--content-search-max-size-mb`, `reindexAfterMinutes` is `--reindex-after-minutes`, and `maxResults` is `--max-prompt-results`, which limits what the prompt shows. A number below zero is an error, and so is a number of results that is not whole, also in the config.
  - The ignore patterns of the index match the case as the platform does, whatever `caseInsensitive` said, and extensions with them on Windows alone (a moved one ignores in any case everywhere). An index of before is built anew once.
  - A config of before is moved when a command runs, never by the help or the version, and kept in the history. Its words of `defaultPreset` are defaults of `bfind search`.
  - In `--include` and `--ignore`, as in every glob, `a|b` is either, and `[|]` is the character. A regex is not split. Parentheses without a `|` are characters, as in `Files (x86)/*`, and `[!a]` is any character but `a`.
  - A value that is given replaces a default, but not of `--include`, `--ignore` and `--ignore-regex`, where the default preset added to it: with `--ext md` moved, a typed `--ext ts` finds only `.ts`.
  - A preset that is named replaces those that the default of `--presets` names.
  - A `!` at the start of a pattern now says what is not ignored after all, where it meant all but the pattern: a glob of an old config that has one is not moved. A `!regex` of file paths is moved, and now takes back out.
  - An include in the config or in `BFIND_INDEX_INCLUDE` has to be absolute: one that is not is an error that names it.
  - `--clip` alone copies the paths.
  - A mistake in the config stops only what it concerns: one in the defaults of `bfind index` leaves a search to the index there is, and `bfind completion print powershell` and `bfind completion print bash` run with any config but one with a mistake in their own defaults.
  - A preset with a number that its option does not take is not saved.
  - No config file is written before something is saved to it, or `bfind config edit` opens it.
  - `bfind config check` lists every mistake of the config with the commands that each stops, and exits with 1 when there is one. The error of a stopped command ends with it. It also lists each preset that cannot be parsed, and each with a number that a search refuses.

### Minor Changes

- 614cf5f: The `?` help of the prompt starts with `This search`: the command line that searches as what is typed does, with the presets read in and nothing said twice. While `--presets` has a default, the names typed stay in it.
- 2dadbd0: A search typed in the prompt can be a command of the history of your shell, PowerShell or bash: up-arrow gives `bfind --interactive --ext .txt`, not `bfind -i`. `bfind completion install <powershell|bash>` adds the one line this takes to the profile of the shell, after asking, and `bfind completion uninstall` takes it out; `bfind completion print` prints what the line loads. `--clip command` quotes more safely for PowerShell, as a word with a curly quote or a comma, and for Git Bash when bfind runs by that line.

  Tab completes the commands, the flags and their values, as the names of the presets, in PowerShell and bash: the same line of the profile adds it at the next start of the shell. The help and the other commands that are no search start faster. `completion` is a command now: search for the word with `bfind search completion`.

### Patch Changes

- 7a2f455: `bfind` and `open-repo` no longer load `fs-extra`, and `resolveDirpathGlobs` does not either: `node:fs` is used, so a search, a build of the index and opening a repo load less.
- 4a0c429: The search, the prompt and the ignore globs of `bfind index` are faster. What they find is the same.
- 21207ac: `bfind index` lists the file types that have the same number of files in alphabetical order. Before, their order differed from one build to the next.
- 5ba4edf: The help says the defaults that differ by platform or user in words, the same on every machine. The README lists every command with its help.
- ed614d0: The index holds every file: some were left out without a word, among them hard links, files with the name of an ignored directory (`dist`) and, on Windows, files that share their name with another. A volume mounted inside itself is indexed once. A failing disk behind a link or in the `PATH` no longer stops a build. The order is now the same for the same files. An index built before is built anew at the next search.
- 5d55b0a: In the help, the long flags of the options start in the same column, also for an option without a short flag. `optionTerm` of `Help` has a new second parameter for this: the options that it is listed with.
- 57d3978: In the help, the value that an option takes (`<name>`, `[regexes...]`) is dimmed, as the arguments of a subcommand are.

## 5.0.1

### Patch Changes

- 5e85bfe: Rebuilt with the current versions of the libraries that are bundled into it.

## 5.0.0

### Major Changes

- ef2a346: - A `-t` term that starts with `!` now leaves out the files it matches; write `\!` to search for a `!`.
  - Presets, the prompt and the history read quotes: a word that starts with `'` or `"` runs to the next same quote before whitespace, without the quotes. A preset that cannot be read, or that has a control character, now fails when the config loads.
  - A word of the command line with whitespace stays one word.
  - What is typed wins over what a preset says, in the prompt too.
  - New: `bfind presets`, `bfind presets set` and `remove`, and the action `savePreset`.
  - `--text=foo` is read as `--text foo`, on the command line, in the prompt and in a preset, and so are `-tfoo` and flags given together (`-nI`) on the command line. They were read as globs, which found nothing.
  - A search with a line break in it is left out of the history, which it split in two.
  - A `config.json` that is no JSON is reported with its line and column.
- 6a900d0: What to change:

  - A search covers the current working directory, not all that is indexed: `-c <dir>` names another, as your home directory.
  - Paths below the current working directory are relative to it, any other one absolute. `-A, --absolute` shows every one absolute.
  - `-R, --relative` is gone, as that is the default: remove it from your presets and scripts. The search history drops it by itself.
  - `-i` searches in the prompt and `-I` prints the paths, as before. `-n` puts `:line:column` after each path and `-N` takes it back.
  - What every search starts from is `defaultPreset` of the config, a line as a preset has it: `bfind presets default <words...>` sets it.

### Minor Changes

- fb08362: `-n, --line-numbers` shows each path of a content search (`-t`) as `path:line:column`, of the first match of the first term: in the prompt, in what is printed and copied, and as the place where VS Code opens the file. `-N, --no-line-numbers` takes back that of a preset.

  Fixed: a byte order mark at the start of a file is no part of its text, so `-t '^import'` matches its first line. `openInEditor` and `openWithDefaultApp` open every file selected, not only the first, and take a path that starts with a dash for a path, not an option.

- 44a83bb: `bfind [presets...] [options]` searches, as `bfind search` does (also `s`, and `files` or `f` as before), which is not listed in the help. `-s, --save-preset <name>` saves the search of the command line as a preset, without searching: not `--debug`. `-i, --interactive` takes back the `-I, --no-interactive` of a preset, which a preset can now have: the later one wins.

### Patch Changes

- 60d6265: The help of `bfind` wraps a line that is too long for the terminal, where it cut it off.
- 9a91cda: With `printScanErrors` on, a search directory of `rootdirs` that cannot be read is named with the reason, instead of being left out without a word. A build that cannot save the index no longer leaves its unfinished directory behind, so they do not pile up on a full disk. A build now fails on an unexpected error, such as an I/O error, while it reads a directory of `PATH` or follows a link, instead of leaving files out of the index.
- 9d57b8b: The search prompt starts at the top of the terminal. What was on the screen is scrolled into the scrollback, not erased.
- 0daefcf: The `?` help of the prompt is short enough for 80 columns and lists all presets by name, in magenta. The details are in the description of `bfind --help`.
- 61edb89: With `printScanErrors` on, a directory that a wildcard of `rootdirs` matches and that cannot be read is named with the reason, as one named directly. Such a directory that is in use or on a share that cannot be reached no longer fails the build. The app execution aliases of Windows, such as `winget.exe` and `wt.exe`, are now indexed.
- 4bc0062: With `printScanErrors` on, a directory that cannot be listed for a wildcard of `rootdirs`, such as `X` in `X/*`, is named with the reason, instead of matching nothing without a word, and so is a directory after a wildcard that cannot be read, such as another user's `AppData` for `C:/Users/*/AppData`. A build now fails on an unexpected error while the wildcards are matched. A match of `rootdirs` whose path is too long to follow is left out instead of failing the build.
- 2124b90: No color where `NO_COLOR` is set and not empty.
- c7d23a9: Messages and docs say `directory`.
- 856dad0: Output to a pipe or a file has no color. `FORCE_COLOR=1` keeps it, also where `NO_COLOR` is set.
- cee97c6: The README is corrected where it did not match the package.
- b401102: Rebuilt with the current versions of the libraries that are bundled into it.
- e0b8fea: An error that comes from a bug is thrown, where it was taken for "nothing there" and passed over in silence: in `findPackageManagerOfDirectory` of run, `isLinuxProgramInstalled` of os, `config history` of cli-config, and the reading of the config, the index lock and the files searched of bfind. A file that is missing, locked or not valid is handled as before.

## 4.0.8

### Patch Changes

- 158cd9f: The index is no longer lost to one folder of `PATH` that there is no right to, or that is gone while it is read: it is left out, and told with `printScanErrors`.
- 33038b0: Rebuilt with the current versions of the libraries that are bundled into it.

## 4.0.7

### Patch Changes

- ff4e886: Rebuilt with the current versions of the libraries that are bundled into it.

## 4.0.6

### Patch Changes

- 9f24cde: Rebuilt with the current versions of the libraries that are bundled into it.

## 4.0.5

### Patch Changes

- 60eb7ed: Rebuilt with the current versions of the libraries that are bundled into it.

## 4.0.4

### Patch Changes

- 5eb7cbc: Rebuilt with the current versions of the libraries that are bundled into it.

## 4.0.3

### Patch Changes

- 93d14e4: Rebuilt with the current versions of the libraries that are bundled into it.

## 4.0.2

### Patch Changes

- 61ea7d5: Rebuilt with the current versions of the libraries that are bundled into it.

## 4.0.1

### Patch Changes

- 7c3350e: What is thrown on after a failure is always an Error: any other thrown value is its `cause`.
- c74c721: Rebuilt with the current versions of the libraries that are bundled into it.

## 4.0.0

### Major Changes

- 37787e7: `bfind search` (`bfind s`) is `bfind files` (`bfind f`).
- 0ed5277: The terms of the path of `bfind files` are globs, given by `-f, --filepath [globs...]` (was `-p, --path`), and `-g, --glob` is gone. On the command line they are given by `-f` only: `bfind f src` is an error, `bfind f -f src` searches. In the prompt, the words typed before any option are globs of the path, as before. A glob without wildcards is found anywhere in the path, as a term was. One with wildcards (`src/*.ts`) must match the path to its end, at any depth unless it is absolute, so a `[`, `(`, `{`, `*` or `?` in a term is no longer text: a `[` in a path is written `[[]`. Wildcards do not count for the two characters that a search starts from.

  The file types are gone: `-t, --type`, `bfind config types`, and `ignoreTypes` and `types` of the config, which are left unused in a config that has them, and the counts of the types of `bfind index -c`. A preset of the config groups extensions in place of a type: `"presets": { "ts": "-e ts tsx mts cts" }`. `-e` takes extensions with or without the dot, separated by spaces, not `|`. To leave files of a type out of the index, use `ignoreFileExtensionsGlob` or `ignoreFilenamesGlob` of the config.

  A search ignores what has `!` before it: a glob of the path (`src !test`, quoted on a command line for bash: `'!test'`), and an extension (`-e ts !json`). `-b, --basename [globs...]` takes globs of the name of the file alone: `-b '*.test.ts' '!e2e'`. What is ignored only narrows a search: it starts none.

  A search saved before, which `-l` types again, is read by the options as they are now: edit one that has `-p`, `-f`, `-g`, `-x` or `-t`.

- e02daab: `bfind files -t, --text [regexes...]` (was `-f, --file`, and `-x, --regex` is gone) searches the contents of the files with regexes, in the prompt too. A file must match each of them. A regex is written plain, which matches the case (`-t useMemo`), or as in JavaScript with its flags (`-t /usememo/i` in any case). In Git Bash, which makes a word that starts with `/` a Windows path, write a backslash before it: `-t '\/usememo/i'`. bfind says so when Git Bash has made a regex a path. `^` and `$` are the ends of a line, a space is written `\s`, as what is typed is split at spaces, and a regex operator is escaped (`useMemo\(`). A regex that is none is said in place of the paths, and is an error with `-I`.

  A search of the contents that reads many files for the first time takes less than half the time: the words of each file are no longer gathered. The texts of the files read are kept in place of their words, up to the same 250 million characters, which is about half as many files. A regex without an alternative (`-t '|'`) no longer makes the files be read.

### Minor Changes

- 5fc1ebb: The config option `contentSearchMaxSizeMB` (default 1) sets the largest file whose contents a search reads. A file with an extension known to be binary, such as `.png`, is no longer read.
- fc41834: The contents of files (`-t`) are searched in a thread of its own, so the prompt is never held up: not by a regex that takes long, and not by many files. A file in which a regex takes longer than 200 ms is skipped: the prompt says how many were (`2 files skipped: a regex took too long in them`), and `-I` says it on stderr. While a search of the contents has found nothing yet, the prompt keeps showing what was found before. The first search of the contents in a run waits about 40 ms for the thread to start: it loads only the search of the contents, not the rest of bfind.
- 37787e7: `bfind files -a, --action [actions...]` says what enter in the prompt does with the files selected, without asking: `-a openInEditor`, in place of `defaultActions` of the config. It can be typed in the prompt too. An action it cannot do with so many files, or a word that is no action, is told of, and then it asks. With `-I` it is an error.
- 37787e7: `bfind files [presets...]` types the options of presets of the config before what is given, as `-l` types what was searched last: with `"presets": { "docs": "-f docs -e md" }`, `bfind f +docs -t foo` opens the prompt with `-f docs -e md -t foo` typed. A preset is typed as `+docs` in the prompt too. A preset has options and their values only, as they are typed in the prompt. A word that is no preset, and a word of a preset that is no option nor the value of one, are errors. The command that the prompt copies gives the globs of the path by `-f`, and the presets as `+docs`.

### Patch Changes

- 37787e7: The help of bfind and of each of its commands ends with examples: `bfind --help` with those of every command.
- 90a6cf7: `bfind -v` prints the version (was `-V`).
- 8e59a77: `helpConfiguration()` is renamed `extendHelp()`, and its callback is required. `setHelp()` is removed: replace a method of the `Help` in `extendHelp()` in place of a `Help` of your own. `setHelpSettings({ recursive: true, ... })` sets the settings of the help (`HelpSettings`), as `Help.setSettings()` does.

## 3.1.0

### Minor Changes

- 39a003c: The config file names its JSON Schema, saved beside it, so an editor such as VS Code describes, completes and checks the settings.
- 1cebc48: The config's `defaultActions` sets what enter in the search prompt does with the files, of `copyPaths`, `copyCommand`, `print`, `openInEditor` and `openWithDefaultApp`. With `ask`, as `["ask"]` by default, it asks what to do, as ctrl+o does, with the others chosen already. Enter no longer prints and copies the paths unless `defaultActions` says so.
- f06feaa: `bfind search -g, --glob <pattern>`: a glob the path must match, also typed in the prompt. Below the directory searched (`-c`), at any depth unless it is absolute.
- 915399b: `bfind search -I, --no-interactive` prints the paths found, a line each, without the prompt: for a pipe. It waits for the index when there is none yet and for the search of the contents (`-f`), and exits with 1 when nothing is found.
- 3c88b32: In the search prompt, ctrl+o asks what to do with the selected files, any of: copy the paths or the command of the search to the clipboard, print the paths, open them in the text editor (at most 25) or with the default app of their type (at most 3). What is searched is kept in a history, which page up/down type.
- 96c3f54: In the search prompt, a `?` typed last (alone, or after a space) lists the options of `bfind search` with their descriptions, in place of the paths found.
- 5aa079e: The config's `rootdirsIncludePATH` indexes the files directly in the directories of the PATH environment variable too: not those in directories below them.
- eacda63: `bfind search -l, --last` opens the prompt with what was searched last typed, and what else is given after it.

### Patch Changes

- db84207: `bfind index -c` counts the extension of every path it indexes, also of one that is no regular file, as a link: the counts add up to the files indexed.
- 6e18a5a: `bfind index` no longer prints the ten most common extensions. With `-c, --counts` it prints the count of every extension it indexed (`fileExtensions`, with the files without one under an empty name) and of every file type (`fileTypes`): the files whose name matches a glob of the type, 0 for a type without files. With `-J, --json` it prints what it did as JSON, and how far it is to stderr.
- 9fa816f: A link to a directory, or to nothing, is no longer indexed as a file. With `printScanErrors`, a root directory that cannot be read is told once, not twice.
- 0a2bbc0: With `reindexAfterMinutes` 0, an index is outdated also in the instant it is written, and when its time is ahead of the clock.
- 76b2158: Every entry of `rootdirs` is a glob: a path is one too, unless its name has glob syntax (`data[1]` is written `data[[]1]`). Entries that name one folder in another case or with other slashes (`c:/x`, `C:\x\`, `C:/X` on Windows) are indexed once, not once for each.
- 70df8e0: Refactored by the Clean Code rules. Nothing changes for a user.
- 514b6b6: es-toolkit's functions are imported each by its own path, not from the package root, which loads all of it: bfind starts about 35 ms sooner.
- 1b86506: `isCancel` of `@bemoje/prompt` tells whether a prompt of it was cancelled. bfind and pkg-runner ask it: Ctrl+C in their prompt was not taken for a cancel where clack was loaded twice, as when they run from source in a folder whose drive letter is lower case.

## 3.0.0

### Major Changes

- f53c8ae: `bfind config` has subcommands in place of its options: `edit` opens the editor (also for a config that is not valid, to fix it), `path` (was `--path`), `paths` lists what is in the folder of the config, `history` shows where the copies of earlier configs are, `restore <file>` goes back to one, and `reset` (was `--reset`). Every config that differs from the one before is kept as a copy. `restore` and `reset` ask first, unless `-y`. Each subcommand has a short alias: `e`, `p`, `ps`, `t`, `h`, `r`, `R`.
- f2c0d32: The config ignores by regexes and by globs, of directory paths and names, file paths and names, and file extensions: `ignoreDirpathsRegex`, `ignoreDirpathsGlob`, `ignoreDirnamesRegex`, `ignoreDirnamesGlob`, `ignoreFilepathsRegex`, `ignoreFilepathsGlob`, `ignoreFilenamesRegex`, `ignoreFilenamesGlob`, `ignoreFileExtensionsRegex`, `ignoreFileExtensionsGlob`. These replace `ignoreDirpaths`, `ignoreFilepaths` and `ignoreFileExtensions`, which are no longer read. `rootdirs` takes globs as well as paths, and is the home directory in a new config, which also ignores no file extension.

### Minor Changes

- e914a6c: File types, those of ripgrep: `-t ts|css` searches only files of those types, `ignoreTypes` of the config leaves them out of the index, and `types` adds types of your own, replaces one, or removes one with `[]`. `bfind config types` lists them. Files without an extension are indexed too, so `-t make` or `-t license` finds `Makefile` and `LICENSE`.
- 02e57b5: - A search of the paths looks at every path of the index, where it looked words up in it. It now finds what it missed: a term in the middle of a word of more than 24 characters (`multiselect` in `AutocompleteMultiselectPrompt.ts`), a term that starts with a dot and is no file extension (`.test`), and a term written with backslashes (`apps\bfind`).
  - The index holds the paths of the files only: it is smaller and built faster. An index of an older version is outdated: the first search builds a new one, and searches the old one until it is done.
  - A search of the contents (`-f`) does not search a file again that did not match, when more of a term is typed or a term is added. The words it keeps of the files read are limited to 250 million characters: over it, the files read first are read again when a search asks for them.
  - `bfind index` no longer prints `keywordsIndexed` and `fileRefsIndexed`.
  - The defaults of a new config: `caseInsensitive` is on only on Windows, and `maxResults` is `0`, which shows every path found.

### Patch Changes

- 291db1a: The index built in the background is started by `runSelf` of `@bemoje/run`.
- 8c1dce5: The code of `bfind search` is reorganized: nothing changes in how it searches.

## 2.0.0

### Major Changes

- Released as 2.0.0: 1.0.0 was taken on npm by an earlier bfind. The changes are those of 1.0.0.

## 1.0.0

### Major Changes

- 3a3d16e: Moved from the tsmono repo, and built on the libs of this repo:

  - `bfind config` opens the config file in a text editor (`--path` prints where it is), in place of the config commands of the old CLI. Settings of the old CLI are not carried over.
  - A search keeps the index up to date: it builds it anew in the background when there is none, when it is older than `reindexAfterMinutes` of the config (10), or when the config of what is indexed changed. The prompt opens at once on the index there is, and searches the new one when it is done. `bfind index` builds it now.
  - `bfind search` finds files only, and is a prompt that searches as you type, where any number of paths can be selected and which says how many paths match. Those selected are printed and copied to the clipboard, one a line. The search terms of the path are its arguments, and more can follow other options with `-p, --path`; those of the content are given with `-f, --file` (with no terms of the path, they search every file). The contents are searched in the background, and the matches show as they are found; a term is found in a word of a file, ignoring case, and a file over 1 MB or that is no text is not searched. A term of the path is found in the name of any directory above a file too, where only the names that the index holds were searched, and the command line, as it is written, is what the prompt starts with typed. In the prompt the words typed are terms of the path, and an option works as a word of its own: `key1 key2 -f someMethodName`, where `-fname` is a search term. A term with `|` matches when any of its parts does: `.ts|.mjs`.
  - `-e, --ext` searches only the files with the extensions given. The prompt shows under the matches how many there are of each file extension, the most first, as many as fit in a line.
  - `maxResults` is how many paths the prompt shows (`0` for all).
  - An error during `bfind index` is no longer ignored: one that is not about reading a path ends the run.
  - Every path has forward slashes, also on Windows.
  - `-c, --cwd [dir]` takes the directory to search, the current working directory when none is given. It no longer takes in a sibling that starts with the same name (`/a/bc` for `/a/b`), and on Windows ignores case. `-R, --relative` shows the paths relative to the current working directory, and searches only it unless `-c` gives another. With either, a term of the path is found only in the part of a path below the directory searched.
  - `-d, --dir` and `--pipe` are removed, and `-e, --extensions` is `-e, --ext`. The index of an older version is not read: the first search builds a new one.
  - An error shows only its message. `-D, --debug` shows its stack trace too.
  - The drives indexed by default on Windows are found without `wmic`, which newer Windows no longer has.

### Patch Changes

- 1785941: A config file that is not valid JSON gives an error that names the file, where it was saved over with the defaults.
