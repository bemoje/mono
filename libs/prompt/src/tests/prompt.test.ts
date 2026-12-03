import { AutocompleteMultiselectPrompt } from '../AutocompleteMultiselectPrompt'
import { AutocompletePrompt } from '../AutocompletePrompt'
import { ConfirmPrompt } from '../ConfirmPrompt'
import { DatePrompt } from '../DatePrompt'
import { InvisiblePrompt } from '../InvisiblePrompt'
import { ListPrompt } from '../ListPrompt'
import { MultiselectPrompt } from '../MultiselectPrompt'
import { NumberPrompt } from '../NumberPrompt'
import { PasswordPrompt } from '../PasswordPrompt'
import { SearchPrompt } from '../SearchPrompt'
import { SelectPrompt } from '../SelectPrompt'
import { TextPrompt } from '../TextPrompt'
import { TogglePrompt } from '../TogglePrompt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { prompt } from '../prompt'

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
