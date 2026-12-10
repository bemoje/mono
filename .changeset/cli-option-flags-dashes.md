---
'@bemoje/cli': patch
---

Option flags whose long name has a dash that is not between two words (`--a--b`, `--a-`) are an `Invalid option format` error, in place of a TypeError.
