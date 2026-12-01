---
'@bemoje/prompt': minor
---

`suggestDefault`, which filters the choices of `prompt.autocomplete()` and `prompt.autocompleteMultiselect()`:

- It now highlights what matched in the titles, as it was meant to: in red where a word is the keyword, in magenta where a word starts with it, and in cyan where a word contains it.
- A first keyword `!C` makes the search case sensitive. It replaces `!I`, which did nothing: letter casing is ignored by default.
- The flags of the first keyword combine: `!CR` is case sensitive and takes the keywords as regular expressions.
