# @bemoje/bfind

Fast (instantaneous) file search anywhere in your system, by an index of the paths of the files.

- The search is a prompt that searches as you type. The paths you select are printed and copied to the clipboard.
- Only the paths are indexed. The contents of the files are searched as they are read (`-f`, by regexes).
- The index looks after itself: a search builds it anew in the background when it is older than `reindexAfterMinutes` of the config, and searches the new one when it is done.

## Installation

```sh
npm install -g @bemoje/bfin # m install -g @bemoje/bfind
```

## Usage

```sh
bfind files                            # open the prompt (alias: bfind f)
bfind files -f src index.ts -t foo     # open it with '-f src index.ts -t foo' typed: 'src' and 'index.ts' in the path, 'foo' in the content
bfind files -f src -t '^export\sclass' # ... with a line in the content that the regex matches
bfind files -f src -t '/usememo/i'     # ... with 'useMemo' in any case
bfind files -f 'src/**/*.ts' '!test'   # files whose path matches the glob, and has no 'test' in it
bfind files -f src -e ts tsx json      # files with the extension .ts, .tsx or .json
bfind files -b '*.test.ts' '!e2e'      # files whose name matches the glob, and has no 'e2e' in it
bfind files +docs -t foo               # with the options of the preset docs of the config typed first
bfind config edit                      # edit the config file: what is indexed, ignored, and how many results are shown
bfind config history                   # where the copies of earlier configs are: bfind config restore <file> goes back to one
bfind index                            # build the index anew now, without waiting for a search to do it
```

On the command line, the globs of the path are given by `-f`. Presets of the config are typed as `+docs`, on the command line and in the prompt: `"presets": { "docs": "-f docs -e md" }`. On the command line, their options are typed before what else is given, as `-l` types what was searched last. A preset has options and their values only, as they are typed in the prompt.

In the prompt, the words typed before any option are globs of the path too (`-f` adds more after another option). A glob without wildcards is found anywhere in the path. One with wildcards (`src/*.ts`) must match the path to its end, at any depth unless it is absolute. A glob with `!` before it must not match (`src !test`; on a command line `'!test'`, quoted for bash). `-b` takes globs of the name of the file alone (`-b '*.test.ts' '!e2e'`). A `[` in a path is written `[[]`.

The options of `bfind files` work too, each as a word of its own: `-t` for regexes of the content (`-t ^export\s+class`, which matches the case, or `-t /^export\s+class/i` with flags, or in Git Bash, which makes a word that starts with `/` a path, `-t '\/^export\s+class/i'`: `^` and `$` are the ends of a line, and a space is written `\s`; a file in which a regex takes longer than 200 ms is skipped, and counted below the paths), `-e` for the extensions of the files (`-e ts tsx`, with or without the dot; `-e !json` leaves them out), `-c` for the current directory only (`-c some/dir` for another: the word after `-c` is the directory, so write `-c .` before more globs), `-R` for paths relative to the current directory, in it only unless `-c` gives another. `-a` says what enter does with the files selected, without asking (`-a openInEditor`): in place of `defaultActions` of the config. With `-c` or `-R`, the globs are matched in the part of a path below the directory. A glob with `|` matches when any of its parts does: `mono .ts|.mjs -t class|abstract` (quote it on a command line, where `|` is a pipe; a glob with wildcards too, which a shell may expand).
