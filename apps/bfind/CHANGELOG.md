# @bemoje/bfind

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
