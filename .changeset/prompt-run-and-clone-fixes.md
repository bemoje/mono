---
'@bemoje/prompt': patch
---

Fixes to `run()` and `clone()` of the prompts:

- `run()` returns the answer also after `.name()` was called. It returned `undefined` for every name but the default one.
- `prompt.select()` and `prompt.multiselect()` find the selected choices by their value, so choices that are given a `value` of their own work. `run()` threw for them.
- `run()` of those two returns `undefined` when the prompt is cancelled, like the other prompts. It threw a `TypeError`.
- `clone()` keeps the streams set with `.stdin()` and `.stdout()`. It made copies of them that read and wrote nothing.
- `DatePrompt.locales()` can be called without a cast: the short month and weekday names it takes are typed as strings.
