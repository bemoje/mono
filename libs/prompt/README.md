# @bemoje/prompt

Terminal prompts for Node.js that `@inquirer/prompts` does not have: a checkbox you narrow by typing, and keyword search for its search prompt.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**AutocompleteMultiselectPrompt**](./src/AutocompleteMultiselectPrompt.ts): The autocomplete multiselect prompt of `@clack/prompts`, as a class: what is typed narrows the options, space (de)selects the one at the cursor, ctrl+a (de)selects every option shown, and enter with nothing selected selects the one at the cursor, or every option shown when typing, and submits. The options may be a function, called with the prompt as `this` each time what is typed changes, to find the options for it. A second key that submits as enter does may be given, and the prompt tells which of the two did. Page up/down go through what was typed before, as what is typed. What is typed is one line: a line break typed or pasted into it is a space, but a return that nothing follows, which is enter. While open, it has the terminal mark what is pasted (bracketed paste), and takes that as text, with no enter in it. While a validation is pending, only a key that cancels is read: no listener of the input gets a key then. Ctrl+d on an empty line, and the end of the input, cancel it as ctrl+c does.
- [**isCancel**](./src/isCancel.ts): Whether what a prompt of this lib resolved to says that it was cancelled. Ask this, not the cancel check of `@clack/prompts`: a program that has loaded clack twice imports one that does not know the cancel symbol of the other, which is the one that the prompts of this lib resolve to.
- [**keywordSource**](./src/keywordSource.ts): The function that the search prompt of `@inquirer/prompts` asks for its choices: those whose names have every keyword typed, best first and highlighted, and every choice before anything is typed. The answer is shown as the name was given.
- [**rankByKeywords**](./src/rankByKeywords.ts): The names that have every keyword of `term` in their words, best first: those where each keyword is a whole word, then those where each starts a word, then the rest, each group in the order of `names`. Each comes with its index in `names`, and with what the keywords match of it highlighted: red for a whole word, magenta at the start of one, cyan elsewhere. A term without keywords gives every name as it is.
- [**searchCheckbox**](./src/searchCheckbox.ts): A prompt of `@inquirer/core` that checks any number of choices, where what is typed narrows the choices to those whose names have every word of it, best first and highlighted. Tab checks or unchecks the choice under the cursor, so that a space separates the words typed, and enter submits. It resolves to the values checked, in the order of the choices, and rejects with the exit error of inquirer when it is cancelled, as the prompts of `@inquirer/prompts` do.

Types:

- [**AutocompleteMultiselectPromptOptions**](./src/types/AutocompleteMultiselectPromptOptions.ts): The options of the autocomplete prompt of `@clack/prompts`, and also a footer, earlier inputs and a second key.
- [**SearchCheckboxConfig**](./src/types/SearchCheckboxConfig.ts): The question, the choices and the limits of a prompt that checks any number of choices.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/prompt
```

For select, checkbox and the other prompts, use [`@inquirer/prompts`](https://www.npmjs.com/package/@inquirer/prompts); a yes or no is also `confirmPrompt` of `@bemoje/terminal`, a line of text `promptInput` of `@bemoje/node`.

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
