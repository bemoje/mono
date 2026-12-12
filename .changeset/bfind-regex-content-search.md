---
'@bemoje/bfind': major
---

`bfind search -f, --file [regexes...]` searches the contents of the files with regexes, in the prompt too: a term of `-f` is no longer text as it is written, so a regex operator in it is escaped (`useMemo\(`). A file must match each of them. The case is ignored unless `-s, --case-sensitive` is given, `^` and `$` are the ends of a line, and a space is written `\s`, as what is typed is split at spaces. A regex that is none is said in place of the paths, and is an error with `-I`.

A search of the contents (`-f`) that reads many files for the first time takes less than half the time: the words of each file are no longer gathered. The texts of the files read are kept in place of their words, up to the same 250 million characters, which is about half as many files. A term of `-f` without an alternative (`-f '|'`) no longer makes the files be read.
