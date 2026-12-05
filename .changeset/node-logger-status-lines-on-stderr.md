---
'@bemoje/node': patch
---

`start` and `done` of `createLogger` (the lines `timer` prints) go to stderr. On stdout they ended up in what the output of a command was piped into.
