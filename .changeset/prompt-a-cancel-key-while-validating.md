---
'@bemoje/prompt': patch
---

`AutocompleteMultiselectPrompt`: ctrl+c or escape while a validation is pending cancels the prompt at once. Every other key does nothing until the validation settles.
