---
'@bemoje/bfind': major
---

The config sets the default of any option of any command, as `"defaults": { "bfind search": { "lineNumbers": true } }`; `bfind config defaults` prints those that hold. A command also takes the options it inherits, as `"bfind index": { "debug": true }`, which goes before what `bfind` sets. It replaces `defaultPreset` and `presets default`. Each such option has an environment variable too, as `BFIND_SEARCH_LINE_NUMBERS`, which goes before the config and after what is typed; a comma always parts a list in one. An error about a value of one says `from environment`.

- The settings of what is indexed are options of `bfind index` now, as `--rootdirs`. The ten ignore lists are two: `--ignore`, globs read as in a `.gitignore` (a name, a path, an absolute path, with a trailing `/` a directory), and `--ignore-regex`, regexes of whole paths with forward slashes, where that of a directory ends in `/`. Both add to their default, and `!pattern` says that what it matches is not ignored after all. In the config each is whole, and bfind writes what it does not have with its own, to add a line to or delete one from. `--print-scan-ignored` names the glob or regex that ignored each path.
- The ignore lists of an old config become `ignore` and `ignoreRegex`. A file name, a file path and an extension now also ignore a directory so named. A config is not moved, and `bfind index` does not build until it is written anew, when it holds a regex of a part of a path (directory path, directory name, file name, extension), a `!pattern`, a `!(...)` or a negated set as `[!a]` in a list of file names, file paths or extensions, a `!pattern` in a directory list at the top of the config (it meant all but that, and would now mean the opposite), or a glob that would mean something else: a backslash, a relative path that starts with a wildcard, or a `!` that would now take out what another list ignores. `bfind config check` says which.
- A search that builds the index anew uses the options that the index was built with.
- The other settings are options of a search now, and a preset can hold them: `caseInsensitive` is `--case-insensitive`, `contentSearchMaxSizeMB` is `--content-search-max-size-mb`, `reindexAfterMinutes` is `--reindex-after-minutes`, and `maxResults` is `--max-prompt-results`, which limits what the prompt shows. A number below zero is an error, and so is a number of results that is not whole, also in the config.
- The ignore patterns of the index match the case as the platform does, whatever `caseInsensitive` said, and extensions with them on Windows alone (a moved one ignores in any case everywhere). An index of before is built anew once.
- A config of before is moved when a command runs, never by the help or the version, and kept in the history. Its words of `defaultPreset` are defaults of `bfind search`.
- A value that is given replaces a default, where the default preset added to it: with `--ext md` moved, a typed `--ext ts` finds only `.ts`.
- A preset that is named replaces those that the default of `--presets` names.
- A `!` at the start of a pattern now says what is not ignored after all, where it meant all but the pattern: a glob of an old config that has one is not moved. A `!regex` of file paths is moved, and now takes back out.
- A root directory in the config or in `BFIND_INDEX_ROOTDIRS` has to be absolute: one that is not is an error that names it.
- `--clip` alone copies the paths.
- A mistake in the config stops only what it concerns: one in the defaults of `bfind index` leaves a search to the index there is, and `bfind completion print powershell` and `bfind completion print bash` run with any config but one with a mistake in their own defaults.
- A preset with a number that its option does not take is not saved.
- No config file is written before something is saved to it, or `bfind config edit` opens it.
- `bfind config check` lists every mistake of the config with the commands that each stops, and exits with 1 when there is one. The error of a stopped command ends with it. It also lists each preset that cannot be read, and each with a number that a search refuses.
