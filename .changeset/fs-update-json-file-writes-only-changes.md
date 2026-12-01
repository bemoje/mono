---
'@bemoje/fs': minor
---

`updateJsonFile` and `updateJsonFileSync` write the file only when the result of the update differs from what the file holds. They wrote it on every call. A file that does not exist, or that is not JSON, is still written whatever the update returns.

The file is written indented by two spaces, with a newline at the end. It was written as one line.
