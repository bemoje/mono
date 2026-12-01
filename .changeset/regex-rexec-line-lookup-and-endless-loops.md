---
'@bemoje/regex': patch
---

`rexec` finds the line and column of each match without reading the whole string again for every match: the string is read once for its line breaks, and each match is then looked up from the line of the one before it. On a long string with many matches that is thousands of times faster, with the same results.

`rexec` also no longer runs forever, until memory is used up, in two cases. A regex without the `g` flag now gives every match, as one with the flag does. And a match that is empty (`/x*/g` on `'ab'`) is stepped past, and reported once at each position.
