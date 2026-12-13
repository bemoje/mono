---
'@bemoje/fs': minor
---

`updateJsonFile` and `updateJsonFileSync` use the default value only when the file is missing. A file that is not JSON, or cannot be read, now throws and is left as it is, where it used to be overwritten. This changes what was documented ("can't be parsed, uses the default value").
