---
'@bemoje/devkit': patch
---

`build-readme` no longer counts lines of code: the placeholder `<!-- LINES_OF_CODE_TABLE -->` in `docs/readmeTemplate.md` is not filled in any more. A template that still has it keeps it as a comment, which does not show in the rendered README.
