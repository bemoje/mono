---
'@bemoje/eslint': minor
---

New rules about comments: `tsdoc-only-on-exports`, `tsdoc-tags`, `no-code-names-in-comments`, `max-comment-line-length`, `no-banner-comments`, `no-template-disable` and `example-link`. They keep comments few, local and about intent. None is in `bemojeRecommended`.

`no-code-names-in-comments` reads what is in backticks as code, and takes as paths of the project what starts with one of its own `folders` or is a subpath of a package of its `scope`. And `max-comment-line-length` lets a line with a web address too long to break stand.
