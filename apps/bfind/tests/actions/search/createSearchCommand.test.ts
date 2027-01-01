import { createSearchCommand } from '../../../src/actions/search/createSearchCommand'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(createSearchCommand.name, () => {
  it('should have the options that a preset may hold, without the built-in ones and those of presets', () => {
    const { options } = createSearchCommand()
    expect(
      options.map((option) => {
        return option.name
      })
    ).toEqual([
      'filepath',
      'basename',
      'ext',
      'cwd',
      'absolute',
      'text',
      'lineNumbers',
      'interactive',
      'open',
      'pipe',
      'clip',
    ])
  })
})
