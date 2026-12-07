---
'@bemoje/prompt': major
---

`@bemoje/prompt` is built on `@inquirer/core`, and keeps only what `@inquirer/prompts` does not have. For the other prompts, use `@inquirer/prompts`.

- Removed: `prompt` and every prompt class (`TextPrompt`, `SelectPrompt`, `AutocompleteMultiselectPrompt`, `SearchPrompt` and the others), `AbstractUserPrompt`, `runSearchPrompt`, `createSearchPromptObject`, `getSearchPromptMetaData`, `PROMPT_META_DATA`, `initChoices`, `suggestDefault`, `regExact`, `regStartsWith`, `regIncludes`, and their types. It no longer depends on `prompts`.
- New: `searchCheckbox({ message, choices, pageSize, required })`, a checkbox narrowed by typing: tab checks, enter submits, and it resolves to the values checked. Its config is the type `SearchCheckboxConfig`.
- New: `keywordSource(choices)`, a `source` for the `search` prompt of `@inquirer/prompts` that ranks and highlights by keywords, as `suggestDefault` did.
- New: `rankByKeywords(term, names)`, that ranking: a whole word first, then the start of one, then anywhere, with the flags `!C` and `!R`.
