---
'@bemoje/types': patch
---

`LocaleMonthShortNames` and `LocaleWeekDayShortNames` are tuples of `string` now. They were tuples of `never`, so no value could be assigned to `monthsShort` and `weekdaysShort` of `LocalesMonths` and `LocalesWeeks` without a cast.
