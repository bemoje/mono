---
'@bemoje/fs': major
---

`updateJsonFile` and `updateJsonFileSync` use the default value only when the file is missing. A file that is not JSON, or cannot be read, now throws and is left as it is, where it used to be overwritten. A caller that relied on the default for such a file must catch the error.

A thrown value that is not an Error arrives as the `cause` of an Error (`toError` of `@bemoje/object`); an Error as it is.
