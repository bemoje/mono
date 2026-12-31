import { createSearchCommand } from '../../../src/actions/search/createSearchCommand'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(createSearchCommand.name, () => {
  it('should have the options that the prompt and a preset take, without the built-in ones', () => {
    const { options } = createSearchCommand()
    expect(
      options.map((option) => {
        return option.name
      })
    ).toEqual(['filepath', 'basename', 'ext', 'cwd', 'absolute', 'text', 'lineNumbers', 'action', 'interactive'])
  })
})
