# @bemoje/bfind

Fast (instantaneous) file search anywhere in your system, by an index of the paths of the files.

- The results are sorted by their last modified date, and directories are shown in cyan.
- Only the paths are indexed, not the contents of the files.

## Installation

```sh
npm install -g @bemoje/bfind
```

## Usage

```sh
bfind index                 # build the index of the configured directories
bfind search src index.ts   # paths that have both 'src' and 'index.ts' in them (alias: bfind s)
bfind search                # search as you type, select paths: they are printed and copied to the clipboard
                            # what is typed takes the options of a search too: key1 key2 -f someMethodName
bfind config                # edit the config file: what is indexed, ignored, and how many results are shown
```

`bfind search --help` lists the options of a search: within the current directory (`-R` with paths relative to it), by the contents of the files, only files (`--no-dirs`) or only directories (`--no-files`), and plain output for a pipe.
