---
'@bemoje/stacktrace': patch
---

`enablePrettyStackTrace` ends the process with exit code 1 once the stack trace is written. Before, a program that crashed printed the stack trace, went on, and ended with exit code 0.
