---
'@bemoje/prompt': minor
---

`AutocompleteMultiselectPrompt`: the autocomplete multiselect prompt of `@clack/prompts` as a class, where ctrl+a (de)selects every option shown and enter with nothing selected selects the one at the cursor, or every option shown. Its `options` may be a function, which finds the options for what is typed, `footer` gives a line to show under the options, `initialUserInput` what is typed when it opens, and `refresh()` shows the options found after `options` returned, as by a search in the background.
