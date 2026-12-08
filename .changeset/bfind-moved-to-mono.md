---
'@bemoje/bfind': major
---

Moved from the tsmono repo, and built on the libs of this repo:

- `bfind config` opens the config file in a text editor (`--path` prints where it is), in place of the config commands of the old CLI. Settings of the old CLI are not carried over.
- A search warns when the config of what is indexed changed since the index was built, in place of deleting the index.
- `maxResults: 0` shows every result, where it showed none.
- The results shown are the most recently modified of all of them, not of the first 5000.
- An error during `bfind index` is no longer ignored: one that is not about reading a path ends the run.
- Every path has forward slashes, also those of the results on Windows.
- `--cwd` no longer takes in a sibling that starts with the same name (`/a/bc` for `/a/b`), and on Windows ignores case.
- `-R, --relative` searches only the current working directory, and shows the paths relative to it.
- `-d, --dir` and `-e, --extensions` are removed. `-O, --only f` shows only the paths of files, and `-O d` only those of directories; they need an index built by this version.
- `bfind search` without search terms opens a prompt that searches as you type, where any number of paths can be selected, and which says how many paths match. What is typed takes the options of a search too: `key1 key2 -f someMethodName`. An option is a word of its own: `-fname` is a search term. Those selected are printed and copied to the clipboard, one a line.
- An error shows only its message. `-D, --debug` shows its stack trace too.
- The drives indexed by default on Windows are found without `wmic`, which newer Windows no longer has.
