# @bemoje/prompt

Terminal prompts for Node.js that `@inquirer/prompts` does not have: a checkbox you narrow by typing, and keyword search for its search prompt.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**AutocompleteMultiselectPrompt**](./src/AutocompleteMultiselectPrompt.ts): The autocomplete multiselect prompt of `@clack/prompts`, as a class: what is typed narrows the options, space (de)selects the one at the cursor, ctrl+a (de)selects every option shown, and enter with nothing selected selects the one at the cursor, or every option shown when typing, and submits. `options` may be a function, called with the prompt as `this` each time what is typed changes, to find the options for it. `secondConfirm` adds a key that submits as enter does: `confirmedWithSecond` tells which one did. Page up/down go through `history`, as what is typed.
- [**isCancel**](./src/isCancel.ts): Whether what a prompt of this lib resolved to (`AutocompleteMultiselectPrompt.start`) says that it was cancelled. Ask this one, not `isCancel` of `@clack/prompts`: a program that has loaded clack twice imports one that does not know the cancel symbol of the other, which is the one that the prompts of this lib resolve to.
- [**keywordSource**](./src/keywordSource.ts): A `source` for the search prompt of `@inquirer/prompts` (`search`): the choices whose names have every keyword typed, best first and highlighted (`rankByKeywords`), and every choice before anything is typed. The answer is shown as the name was given.
- [**rankByKeywords**](./src/rankByKeywords.ts): The names that have every keyword of `term` in their words, best first: those where each keyword is a whole word, then those where each starts a word, then the rest, each group in the order of `names`. Each comes with its index in `names`, and with what the keywords match of it highlighted: red for a whole word, magenta at the start of one, cyan elsewhere. A term without keywords gives every name as it is.
- [**searchCheckbox**](./src/searchCheckbox.ts): A prompt of `@inquirer/core` that checks any number of choices, where what is typed narrows the choices to those whose names have every word of it, best first and highlighted (`rankByKeywords`). Tab checks or unchecks the choice under the cursor, so that a space separates the words typed, and enter submits. It resolves to the values checked, in the order of the choices, and rejects as the prompts of `@inquirer/prompts` do when it is cancelled (`ExitPromptError`).

Types:

- [**AutocompleteMultiselectPromptOptions**](./src/types/AutocompleteMultiselectPromptOptions.ts): What `AutocompleteMultiselectPrompt` is given: the options of the prompt of `@clack/prompts`, a footer and the input to start with.
- [**SearchCheckboxConfig**](./src/types/SearchCheckboxConfig.ts): What `searchCheckbox` is given.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/prompt
```

For text, confirm, select, checkbox and the other prompts, use [`@inquirer/prompts`](https://www.npmjs.com/package/@inquirer/prompts).

## Usage

### A checkbox narrowed by typing

What is typed narrows the choices to those whose names have every word of it, best first. Tab checks the choice at the cursor, and enter submits. Ctrl+C rejects with the `ExitPromptError` of inquirer.

```ts
import { searchCheckbox } from '@bemoje/prompt'

const tasks = await searchCheckbox({
  message: 'The tasks to run:',
  choices: [{ value: 'eslint', description: 'Lint the code' }, { value: 'typecheck', checked: true }, 'test'],
  pageSize: 20,
})
// ['typecheck', 'test']
```

### Keyword search in the search prompt of inquirer

```ts
import { keywordSource } from '@bemoje/prompt'
import { search } from '@inquirer/prompts'

const fruit = await search({ message: 'Fruit:', source: keywordSource(['apple pie', 'pineapple', 'cherry']) })
```

Words separated by spaces must all be in a name; a whole word ranks first, then the start of a word, then anywhere. A first word `!C` makes the search case sensitive, and `!R` takes the words as regular expressions (`!CR` both). `rankByKeywords` is the ranking itself.
