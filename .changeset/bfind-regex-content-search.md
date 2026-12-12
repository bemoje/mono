---
'@bemoje/bfind': major
---

`bfind files -t, --text [regexes...]` (was `-f, --file`, and `-x, --regex` is gone) searches the contents of the files with regexes, in the prompt too. A file must match each of them. A regex is written plain, which matches the case (`-t useMemo`), or as in JavaScript with its flags (`-t /usememo/i` in any case). In Git Bash, which makes a word that starts with `/` a Windows path, write a backslash before it: `-t '\/usememo/i'`. bfind says so when Git Bash has made a regex a path. `^` and `$` are the ends of a line, a space is written `\s`, as what is typed is split at spaces, and a regex operator is escaped (`useMemo\(`). A regex that is none is said in place of the paths, and is an error with `-I`.

A search of the contents that reads many files for the first time takes less than half the time: the words of each file are no longer gathered. The texts of the files read are kept in place of their words, up to the same 250 million characters, which is about half as many files. A regex without an alternative (`-t '|'`) no longer makes the files be read.
