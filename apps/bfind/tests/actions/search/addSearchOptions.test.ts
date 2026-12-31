import { Command } from '@bemoje/cli/Command'
import { SEARCH_ACTIONS } from '../../../src/actions/search/prompt/SearchAction'
import { addSearchOptions } from '../../../src/actions/search/addSearchOptions'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(addSearchOptions.name, () => {
  it('should add the options of a search and of its actions to a command', () => {
    const command = new Command('search').addOption('-l, --last')
    expect(addSearchOptions(command)).toBe(command)
    const added = command.options.filter((option) => {
      return !option.builtin && option.name !== 'last'
    })
    expect(
      added.map((option) => {
        return option.name
      })
    ).toEqual(['filepath', 'basename', 'ext', 'cwd', 'absolute', 'text', 'lineNumbers', 'action', 'interactive'])
    expect(added.at(-2)?.choices).toEqual([...SEARCH_ACTIONS])
    expect(command.parseArgv(['-c', '-t', 'a', 'b', '-A']).opts).toMatchObject({
      cwd: '.',
      text: ['a', 'b'],
      absolute: true,
    })
    expect(command.parseArgv(['-A', '--no-absolute']).opts).toMatchObject({ absolute: false })
    expect(command.parseArgv(['-n']).opts).toMatchObject({ lineNumbers: true })
    expect(command.parseArgv(['-n', '--no-line-numbers']).opts).toMatchObject({ lineNumbers: false })
    expect(command.parseArgv(['--no-line-numbers', '--line-numbers']).opts).toMatchObject({ lineNumbers: true })
    expect(command.parseArgv(['-n', '-N']).opts).toMatchObject({ lineNumbers: false })
    expect(command.parseArgv(['-N', '-n']).opts).toMatchObject({ lineNumbers: true })
    expect(command.parseArgv(['-i']).opts).toMatchObject({ interactive: true })
    expect(command.parseArgv(['-i', '-I']).opts).toMatchObject({ interactive: false })
  })
})
