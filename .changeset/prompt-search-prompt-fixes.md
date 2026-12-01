---
'@bemoje/prompt': patch
---

Fixes to the search prompt (`searchPrompt`, `createSearchPromptObject` and `prompt.search()`):

- A `render` function gets the arguments that its type says: the words of a choice, pre-rendered if `preRender` is given, and the keywords. It got the words twice, plain and pre-rendered, in place of the keywords.
- `searchPrompt(data, { render, preRender })` no longer throws. `prompts` called the two functions itself, without arguments.
- `searchPrompt(data)` no longer throws when it is given no options.
- `input` of the result is what was typed. With a `|` or a stop sequence in it, it was only the last of the parts, put together again with extra spaces. `metadata.originalInput` and `metadata.input` are corrected the same way.
- On a `SearchPrompt`, `.choices()`, `.searchStopSequence()`, `.filtering()`, `.preRender()` and `.render()` can be called more than once. The second call threw.
- `clone()` of a `SearchPrompt` keeps its choices and those options. The clone had none and could not be run.
- The documented defaults are the real ones: `limit` is 30, `searchStopSequence` is `' -- '`, and letter casing is ignored when `filtering.caseSensitive` is false.
