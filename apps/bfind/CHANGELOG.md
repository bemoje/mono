# @bemoje/bfind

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
