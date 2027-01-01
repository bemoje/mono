---
'@bemoje/bfind': minor
---

A search typed in the prompt can be a command of the history of your shell, PowerShell or bash: up-arrow gives `bfind -e .txt`, not `bfind`. `bfind shell install <powershell|bash>` adds the one line this takes to the profile of the shell, `bfind shell` shows it. The action `copyCommand` quotes more safely for PowerShell, as a word with a curly quote or a comma, and for Git Bash when bfind runs by that line.
