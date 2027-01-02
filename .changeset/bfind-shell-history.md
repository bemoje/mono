---
'@bemoje/bfind': minor
---

A search typed in the prompt can be a command of the history of your shell, PowerShell or bash: up-arrow gives `bfind --interactive --ext .txt`, not `bfind -i`. `bfind completion install <powershell|bash>` adds the one line this takes to the profile of the shell, after asking, and `bfind completion uninstall` takes it out; `bfind completion print` prints what the line loads. `--clip command` quotes more safely for PowerShell, as a word with a curly quote or a comma, and for Git Bash when bfind runs by that line.

Tab completes the commands, the flags and their values, as the names of the presets, in PowerShell and bash: the same line of the profile adds it at the next start of the shell. The help and the other commands that are no search start faster. `completion` is a command now: search for the word with `bfind search completion`.
