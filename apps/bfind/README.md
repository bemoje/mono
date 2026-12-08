# @bemoje/bfind

Fast (instantaneous) file search anywhere in your system, by an index of the paths of the files.

- The search is a prompt that searches as you type. The paths you select are printed and copied to the clipboard.
- Only the paths are indexed. The contents of the files are searched as they are read (`-f`).

## Installation

```sh
npm install -g @bemoje/bfind
```

## Usage

```sh
bfind index                          # build the index of the configured directories
bfind search                         # open the prompt (alias: bfind s)
bfind search src index.ts -f foo     # open it with 'src index.ts -f foo' typed: files with 'src' and 'index.ts' in the path and 'foo' in the content
bfind config                         # edit the config file: what is indexed, ignored, and how many results are shown
```

In the prompt, the words typed are the terms of the path (`-p` adds more after another option), and the options of `bfind search` work too, each as a word of its own: `-f` for the content, `-e` for the file extensions (`-e ts|tsx`), `-c` for the current directory only, `-R` for that with paths relative to it. A term with `|` matches when any of its parts does: `mono .ts|.mjs -f export class|abstract` (quote it on a command line, where `|` is a pipe).
