import { Command } from '@bemoje/cli/Command'
import { SEARCH_ACTIONS } from '../../../src/actions/search/prompt/SearchAction'
import { addSearchOptions } from '../../../src/actions/search/addSearchOptions'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(addSearchOptions.name, () => {
  it('should add the options of a search and of its actions to a command', () => {
    const command = new Command('files').addOption('-l, --last')
    expect(addSearchOptions(command)).toBe(command)
    const added = command.options.filter((option) => {
      return !option.builtin && option.name !== 'last'
    })
    expect(
      added.map((option) => {
        return option.name
      })
    ).toEqual(['filepath', 'basename', 'ext', 'cwd', 'relative', 'text', 'action', 'interactive'])
    expect(added.at(-2)?.choices).toEqual([...SEARCH_ACTIONS])
    expect(command.parseArgv(['-c', '-t', 'a', 'b', '--no-relative']).opts).toMatchObject({
      cwd: '.',
      text: ['a', 'b'],
      relative: false,
    })
  })
})
