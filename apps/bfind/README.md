# @bemoje/bfind

Fast (instantaneous) file search anywhere in your system, by an index of the paths of the files.

- The search is a prompt that searches as you type. The paths you select are printed and copied to the clipboard.
- Only the paths are indexed. The contents of the files are searched as they are read (`-f`, by regexes).
- The index looks after itself: a search builds it anew in the background when it is older than `reindexAfterMinutes` of the config, and searches the new one when it is done.

## Installation

```sh
npm install -g @bemoje/bfind
```

## Usage

```sh
bfind search                         # open the prompt (alias: bfind s)
bfind search src index.ts -f foo     # open it with 'src index.ts -f foo' typed: files with 'src' and 'index.ts' in the path and 'foo' in the content
bfind search src -f '^export\sclass' # ... with a line in the content that the regex matches
bfind search 'src/**/*.ts' -P test   # files whose path matches the glob, and has no 'test' in it
bfind config edit                    # edit the config file: what is indexed, ignored, and how many results are shown
bfind config history                 # where the copies of earlier configs are: bfind config restore <file> goes back to one
bfind index                          # build the index anew now, without waiting for a search to do it
```

In the prompt, the words typed are globs of the path (`-p` adds more after another option). A glob without wildcards is found anywhere in the path. One with wildcards (`src/*.ts`) must match the path to its end, at any depth unless it is absolute. `-P` takes globs that the path must not match, as does a glob with `!` before it (`src !test`). A `[` in a path is written `[[]`.

The options of `bfind search` work too, each as a word of its own: `-f` for regexes of the content (`-f ^export\s+class`: the case is ignored unless `-s` is given, `^` and `$` are the ends of a line, and a space is written `\s`; a file in which a regex takes longer than 200 ms is skipped, and counted below the paths), `-e` for the file extensions (`-e ts|tsx`) and `-E` for those to leave out, `-t` for the file types of ripgrep (`-t ts|css`, listed by `bfind config types`) and `-T` for those to leave out, `-c` for the current directory only (`-c some/dir` for another: the word after `-c` is the directory, so write `-c .` before more globs), `-R` for paths relative to the current directory, in it only unless `-c` gives another. With `-c` or `-R`, the globs are matched in the part of a path below the directory. A glob with `|` matches when any of its parts does: `mono .ts|.mjs -f class|abstract` (quote it on a command line, where `|` is a pipe; a glob with wildcards too, which a shell may expand).
