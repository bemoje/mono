---
'@bemoje/prompt': patch
---

Fixes to the autocomplete prompts, `clone()` and the search prompt:

- `prompt.autocomplete()`: `run()` returns an empty string when the first choice (`>>`, which selects nothing) is selected. It returned the title of that choice, with the color codes it is shown in.
- `prompt.autocompleteMultiselect()`: `run()` leaves that first choice out of the answer. It was in it as an empty string.
- `clone()` carries over the fields that a subclass adds, as they are. The clone of a subclass had them at their initial values.
- `createSearchPromptObject` and `searchPrompt` no longer write the defaults into the `filtering` object they are given.
