---
'@bemoje/cli': patch
'@bemoje/bfind': patch
---

In the help, the long flags of the options start in the same column, also for an option without a short flag. `optionTerm` of `Help` has a new second parameter for this: the options that it is listed with.
