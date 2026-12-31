---
'@bemoje/bfind': minor
---

`-n, --line-numbers` shows each path of a content search (`-t`) as `path:line:column`, of the first match of the first term: in the prompt, in what is printed and copied, and as the place where VS Code opens the file. `-N, --no-line-numbers` takes back that of a preset.

Fixed: a byte order mark at the start of a file is no part of its text, so `-t '^import'` matches its first line. `openInEditor` and `openWithDefaultApp` open every file selected, not only the first, and take a path that starts with a dash for a path, not an option.
