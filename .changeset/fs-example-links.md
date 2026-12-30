---
'@bemoje/fs': patch
---

The TSDoc of `getFileAge` and `readFileFirstLine` names an example file in place of holding the example, and that of `getFileAge` no longer has a `@param`. Its summary now says it measures from the last change of the content or the metadata, not from the creation. No behaviour changes.
