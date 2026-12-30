---
'@bemoje/prompt': patch
---

`AutocompleteMultiselectPrompt`: ctrl+d on an empty line, or the end of the input, cancels the prompt. Before, it was left half open and never resolved.
