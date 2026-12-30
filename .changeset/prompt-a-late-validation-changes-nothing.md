---
'@bemoje/prompt': patch
---

`AutocompleteMultiselectPrompt`: a validation that settles after the prompt has ended, as after an abort of its signal, no longer draws it again, changes its `state`, writes a line break or turns raw mode off.
