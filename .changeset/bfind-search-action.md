---
'@bemoje/bfind': minor
---

`bfind files -a, --action [actions...]` says what enter in the prompt does with the files selected, without asking: `-a openInEditor`, in place of `defaultActions` of the config. It can be typed in the prompt too. An action it cannot do with so many files, or a word that is no action, is told of, and then it asks. With `-I` it is an error.
