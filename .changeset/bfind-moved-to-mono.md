---
'@bemoje/bfind': major
---

Moved from the tsmono repo, and built on the libs of this repo:

- `bfind config` opens the config file in a text editor (`--path` prints where it is), in place of the config commands of the old CLI. Settings of the old CLI are not carried over.
- A search warns when the config of what is indexed changed since the index was built, in place of deleting the index.
- `bfind search` finds files only, and is a prompt that searches as you type, where any number of paths can be selected and which says how many paths match. Those selected are printed and copied to the clipboard, one a line. The search terms of the path are its arguments, and more can follow other options with `-p, --path`; those of the content are given with `-f, --file` (with no terms of the path, they search every file). The contents are searched in the background, and the matches show as they are found; a term is found in a word of a file, ignoring case, and a file over 1 MB or that is no text is not searched. A term of the path is found in the name of any directory above a file too, where only the names that the index holds were searched, and the command line, as it is written, is what the prompt starts with typed. In the prompt the words typed are terms of the path, and an option works as a word of its own: `key1 key2 -f someMethodName`, where `-fname` is a search term. A term with `|` matches when any of its parts does: `.ts|.mjs`.
- `-e, --ext` searches only the files with the extensions given. The prompt shows under the matches how many there are of each file extension, the most first, as many as fit in a line.
- `maxResults` is how many paths the prompt shows (`0` for all).
- An error during `bfind index` is no longer ignored: one that is not about reading a path ends the run.
- Every path has forward slashes, also on Windows.
- `-c, --cwd` no longer takes in a sibling that starts with the same name (`/a/bc` for `/a/b`), and on Windows ignores case. `-R, --relative` searches the current working directory too, and shows the paths relative to it. With either, a term of the path is found only in the part of a path below the current working directory.
- `-d, --dir` and `--pipe` are removed, and `-e, --extensions` is `-e, --ext`. The index records which paths are directories: build it anew with this version.
- An error shows only its message. `-D, --debug` shows its stack trace too.
- The drives indexed by default on Windows are found without `wmic`, which newer Windows no longer has.
