---
'@bemoje/composition': minor
'@bemoje/prompt': minor
---

The types of the inspector and of the prompts can be imported by themselves: `@bemoje/composition/InspectorTypes` and `@bemoje/prompt/PromptTypes`.

Each lib had two files named `types.ts`, and only one of them could be the `./types` entry of the package. The file that lost is renamed: `inspector/types.ts` is `inspector/InspectorTypes.ts`, and `prompt/core/types.ts` is `prompt/core/PromptTypes.ts`. `@bemoje/composition/types` and `@bemoje/prompt/types` are what they were (the types of parenting, and of suggest), and what the index of each lib exports is unchanged.
