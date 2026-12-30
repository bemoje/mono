---
'@bemoje/os': major
---

`openInDefaultBrowserCommand` gives a command that works: `open` on macOS, `start "" <browser>` on Windows. The URL is quoted so that the shell runs and expands nothing in it. On Windows a program in the current directory that is named as the browser is not started in its place.

Only `http:` and `https:` URLs are accepted now, and anything else throws: another scheme, a path, an empty string. The command holds the URL in its normalized form: `https://example.com` becomes `https://example.com/`.
