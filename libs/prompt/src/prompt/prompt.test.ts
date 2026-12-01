import { AutocompleteMultiselectPrompt } from './core/AutocompleteMultiselectPrompt'
import { AutocompletePrompt } from './core/AutocompletePrompt'
import { ConfirmPrompt } from './core/ConfirmPrompt'
import { DatePrompt } from './core/DatePrompt'
import { InvisiblePrompt } from './core/InvisiblePrompt'
import { ListPrompt } from './core/ListPrompt'
import { MultiselectPrompt } from './core/MultiselectPrompt'
import { NumberPrompt } from './core/NumberPrompt'
import { PasswordPrompt } from './core/PasswordPrompt'
import { SearchPrompt } from './core/SearchPrompt'
import { SelectPrompt } from './core/SelectPrompt'
import { TextPrompt } from './core/TextPrompt'
import { TogglePrompt } from './core/TogglePrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { prompt } from './prompt'

describe('prompt', () => {
  const cases = [
    ['text', prompt.text, TextPrompt, 'text'],
    ['number', prompt.number, NumberPrompt, 'number'],
    ['confirm', prompt.confirm, ConfirmPrompt, 'confirm'],
    ['password', prompt.password, PasswordPrompt, 'password'],
    ['invisible', prompt.invisible, InvisiblePrompt, 'invisible'],
    ['list', prompt.list, ListPrompt, 'list'],
    ['toggle', prompt.toggle, TogglePrompt, 'toggle'],
    ['select', prompt.select, SelectPrompt, 'select'],
    ['multiselect', prompt.multiselect, MultiselectPrompt, 'multiselect'],
    ['autocomplete', prompt.autocomplete, AutocompletePrompt, 'autocomplete'],
    [
      'autocompleteMultiselect',
      prompt.autocompleteMultiselect,
      AutocompleteMultiselectPrompt,
      'autocompleteMultiselect',
    ],
    ['date', prompt.date, DatePrompt, 'date'],
    // A search prompt is an autocomplete prompt with its own way of filtering.
    ['search', prompt.search, SearchPrompt, 'autocomplete'],
  ] as const

  it.each(cases)('%s should create a prompt of its own class with the message', (_, create, PromptClass, type) => {
    const created = create('Message?')
    expect(created).toBeInstanceOf(PromptClass)
    expect(created.getData()).toMatchObject({ type, message: 'Message?' })
  })

  it('should have a factory for every prompt class', () => {
    expect(Object.keys(prompt)).toEqual(cases.map(([name]) => name))
  })
})
