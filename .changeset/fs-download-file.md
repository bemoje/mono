---
'@bemoje/fs': minor
---

New `downloadFile({ url, filepath })` downloads a file with `fetch` and returns its filepath, or the Error if it fails. The file is only created or replaced once the download is complete.
