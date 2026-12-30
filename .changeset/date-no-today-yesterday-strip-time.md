---
'@bemoje/date': major
---

`today`, `yesterday` and `stripTime` are removed: their README said local midnight, their code gave 00:00 UTC of the UTC date.

`monthNameDaRelative` counts from the local month, not the UTC month.

`dateString(0)` is 1970-01-01, not today, and `dateString('')` throws a `RangeError`.

`dateString('2026-02-01')` is that day also west of Greenwich, not the day before.
