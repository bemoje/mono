---
'@bemoje/prompt': patch
---

A closed AutocompleteMultiselectPrompt leaves no listener on its input, so it no longer acts on the keys of a later prompt: its second key could submit that one. A return and line feed is one space, not two. It turns on bracketed paste while open, so that what is pasted never submits, also when it arrives in parts.
