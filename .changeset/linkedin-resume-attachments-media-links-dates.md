---
'linkedin-resume': patch
---

- Text and later roles of a company no longer disappear after an attachment.
- The media links of experience and education are rendered.
- A lone date ('2022', 'Sep 2022') shows as that, not as running to "Present", and projects and grouped roles dated by the year are read. Scrape again to get this. A year is now '2022' in `resume.json`, not '2022-01': change an `ignore` rule that matches such a date.
- A social profile without a URL is not written to `resume.json`.
- With `--no-headless` a logged in user is no longer told to log in.
- The default `outpath` is `resume.pdf` in your home directory. An earlier default in your config still works, also outside Windows.
