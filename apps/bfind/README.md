# @bemoje/bfind

Fast (instantaneous) file search anywhere in your system, by an index of the paths of the files.

- The search is a prompt that searches as you type. `Enter` asks what to do with the paths you select, as print or open them, with copying the command of the search to the clipboard chosen already (`defaultActions` of the config).
- Only the paths are indexed. The contents of the files are searched as they are read (`-t`, by regexes).
- The index looks after itself: a search builds it anew in the background when it is older than `reindexAfterMinutes` of the config, and searches the new one when it is done.

## Installation

```sh
npm install -g @bemoje/bfind
```

## Usage

```sh
bfind                            # open the prompt
bfind -f src index.ts -t foo     # open it with '-f src index.ts -t foo' typed: 'src' and 'index.ts' in the path, 'foo' in the content
bfind -f src -t '^export\sclass' # ... with a line in the content that the regex matches
bfind -f src -t '/usememo/i'     # ... with 'useMemo' in any case
bfind -f 'src/**/*.ts' '!test'   # files whose path matches the glob, and has no 'test' in it
bfind -f src -e ts tsx json      # files with the extension .ts, .tsx or .json
bfind -b '*.test.ts' '!e2e'      # files whose name matches the glob, and has no 'e2e' in it
bfind -f src -t foo '!bar'       # ... with 'foo' in the content, and no 'bar'
bfind -f src -t foo -n           # ... each path with the line and column of 'foo': src/a.ts:250:15
bfind +docs -t foo               # with the options of the preset docs of the config typed first
bfind -e ts -s ts                # save '-e ts' as the preset ts, without searching
bfind presets set docs -f docs -e md   # save those words as the preset docs
bfind presets                    # list the presets; bfind presets remove docs removes one
bfind config edit                # edit the config file: what is indexed, ignored, and how many results are shown
bfind config history             # where the copies of earlier configs are: bfind config restore <file> goes back to one
bfind index                      # build the index anew now, without waiting for a search to do it
```

On the command line, the globs of the path are given by `-f`. Presets of the config are typed as `+docs`, on the command line and in the prompt: `"presets": { "docs": "-f docs -e md" }`. On the command line, their options are typed before what else is given, as `-l` types what was searched last. What is typed wins over what a preset says, on the command line and in the prompt: `+docs --no-relative` is not relative, though the preset has `-R`. A preset has options and their values only, as they are typed in the prompt.

The preset named `default` is part of every search, before all else, so what is typed or a preset named says otherwise wins (`--no-relative` over `-R`; values of a list, as `-e`, add up). It is not typed in the prompt. An empty one does nothing.

`-I, --no-interactive` prints the paths, a line each, without the prompt. A preset has it too, as `bfind -s default --no-interactive`, and `--interactive` takes it back: of the two, the later one wins, the preset `default` first, then those named, then what is typed. `--no-relative` takes back `-R` likewise. In the prompt the two change nothing, but are saved with the search.

`-n, --line-numbers` puts the place of a match after each path, as `path:line:column`: of the first match in the file of the first `-t` term that is not negated. Both count from 1, the column as VS Code takes it (a tab is one, an emoji two). The paths shown, printed and copied have it, and `openInEditor` opens VS Code there; else a file is opened by its path alone. Without `-t` it does nothing, so a preset may have it, and `--no-line-numbers` takes it back.

`-s, --save-preset <name>` saves the command line as a preset, without searching: `bfind -e ts -s default` sets the default. With presets named, as `bfind +docs -t foo -s x`, what they say is saved in their place.

`bfind presets set <name> <words...>` saves the words as your shell reads them, so what works in the terminal works as a preset, with no JSON to write by hand. In the prompt, the action `savePreset` asks a name and saves the search that was run.

A preset, the text of the prompt and the history are each one line, cut into words at whitespace. A word that starts with `'` or `"` runs to the next same quote that is followed by whitespace or the end of the line, and has all between them as it is; a quote elsewhere is a character like any other, and a backslash is never special. So these presets are lines in which the quotes hold the regex and the glob:

```text
--text '/(\s+\*+|\s*[/][/])\s+[^\n]*\b([/a-z0-9-]+[.])[a-z]{2,4}\b/i'
--basename '!*.{test,spec}.ts'
```

In `config.json`, which is JSON, each backslash is written twice. A preset that cannot be read (a quote that nothing closes, an option that a search does not have, a control character, as JSON makes of a `\b` or `\n` whose backslash is written once) fails when the config loads.

In the prompt, the words typed before any option are globs of the path too (`-f` adds more after another option). A glob without wildcards is found anywhere in the path. One with wildcards (`src/*.ts`) must match the path to its end, at any depth unless it is absolute. A glob with `!` before it must not match (`src !test`; on a command line `'!test'`, quoted for bash). `-b` takes globs of the name of the file alone (`-b '*.test.ts' '!e2e'`). A `[` in a path is written `[[]`.

The options of `bfind` work too, each as a word of its own, or with its value as `--text=foo`, which a value that starts with a dash needs (`--text=--foo`): `-t` for regexes of the content (`-t ^export\s+class`, which matches the case, or `-t /^export\s+class/i` with flags, or in Git Bash, which makes a word that starts with `/` a path, `-t '\/^export\s+class/i'`: `^` and `$` are the ends of a line, and a space is written `\s`; a file in which a regex takes longer than 200 ms is skipped, and counted below the paths; a term with `!` before it leaves out the files it matches, as `-t foo !bar !/baz/i` does, and `\!==` searches for `!==`; in Git Bash `'!\/bar/i'`), `-e` for the extensions of the files (`-e ts tsx`, with or without the dot; `-e !json` leaves them out), `-c` for the current directory only (`-c some/dir` for another: the word after `-c` is the directory, so write `-c .` before more globs), `-R` for paths relative to the current directory, in it only unless `-c` gives another (with `relativeAtGitRoot: true` in the config, also without `-R` when the current directory is the root of a git repository, that is, holds `.git`; `--no-relative` turns it off). `-a` says what enter does with the files selected, without asking (`-a openInEditor`): in place of `defaultActions` of the config. With `-c` or `-R`, the globs are matched in the part of a path below the directory. A glob with `|` matches when any of its parts does: `mono .ts|.mjs -t class|abstract` (quote it on a command line, where `|` is a pipe; a glob with wildcards too, which a shell may expand).
