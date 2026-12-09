---
'@bemoje/bfind': minor
---

- A search of the paths looks at every path of the index, where it looked words up in it. It now finds what it missed: a term in the middle of a word of more than 24 characters (`multiselect` in `AutocompleteMultiselectPrompt.ts`), a term that starts with a dot and is no file extension (`.test`), and a term written with backslashes (`apps\bfind`).
- The index holds the paths of the files only: it is smaller and built faster. An index of an older version is outdated: the first search builds a new one, and searches the old one until it is done.
- A search of the contents (`-f`) does not search a file again that did not match, when more of a term is typed or a term is added. The words it keeps of the files read are limited to 250 million characters: over it, the files read first are read again when a search asks for them.
- `bfind index` no longer prints `keywordsIndexed` and `fileRefsIndexed`.
- The defaults of a new config: `caseInsensitive` is on only on Windows, and `maxResults` is `0`, which shows every path found.
