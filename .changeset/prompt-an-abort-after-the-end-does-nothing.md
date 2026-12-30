---
'@bemoje/prompt': patch
---

`AutocompleteMultiselectPrompt`: aborting the signal of a prompt that was submitted or cancelled no longer writes a line break, turns raw mode off (also under a later prompt) or changes its `state`.
