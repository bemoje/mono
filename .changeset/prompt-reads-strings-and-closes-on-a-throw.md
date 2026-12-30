---
'@bemoje/prompt': patch
---

AutocompleteMultiselectPrompt reads an input that gives strings, as after `setEncoding`, instead of throwing on the first key. What is thrown while it is open, as by drawing it or by its options function, now closes it and rejects, instead of leaving it half-open.
