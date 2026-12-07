---
'@bemoje/prompt': major
---

The prompts set only what `prompts` reads for their type, and a few bugs are fixed.

- `AutocompleteMultiselectPrompt`: `limit` sets how many choices are shown at once (`optionsPerPage`), 40 by default; it did nothing, and 10 were shown. `suggest` and `initial` are removed, and so is the type parameter: `prompts` filters this prompt by title itself and starts from the `selected` of each choice. The first choice `>>`, which selected nothing, is gone.
- `AutocompletePrompt`: `hint`, `warn`, `min` and `max` are removed: `prompts` reads none of them for an autocomplete.
- `DatePrompt`: a cancelled prompt gives undefined, as the other prompts do, where it gave a date that is not valid.
- `suggestDefault`: a space at the end or several between the keywords change nothing; they made the exact matches lose their place first.
- `initChoices`: a choice keeps the title it was first given when its prompt is run again, where a second run started from the titles the first had colored.
