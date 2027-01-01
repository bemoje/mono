import { describe } from 'vitest'
import { expect } from 'vitest'
import { givenOptions } from '../../helpers/givenOptions'
import { it } from 'vitest'
import { promptOptions } from '../../helpers/searchCommand'
import { readSearchLine } from '../../../src/actions/search/prompt/readSearchLine'
import { searchOptionsOf } from '../../../src/actions/search/searchOptionsOf'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

describe(searchOptionsOf.name, () => {
  const config = {
    presets: { ts: '-e ts tsx -n', docs: '-p ts -f docs' },
    defaultPreset: '-i --clip command',
  }
  const expected = {
    interactive: true,
    filepath: ['foo', 'docs'],
    presets: ['docs'],
    ext: ['.ts', '.tsx'],
    lineNumbers: false,
    clip: 'command',
  }

  it('should read the default preset first, each preset where it is named, and let --no- turn a flag off', () => {
    const given = readSearchLine('foo -p docs --no-line-numbers', promptOptions())
    expect(searchOptionsOf(given, config)).toEqual(expected)
  })

  it('should say the same for the words of the command line as for those typed in the prompt', () => {
    const typed = readSearchLine('-a -e md', promptOptions())
    expect(searchOptionsOf(givenOptions('-a', '-e', 'md'), config)).toEqual(searchOptionsOf(typed, config))
  })

  it('should throw for a name that is no preset', () => {
    const given = readSearchLine('-p nosuch', promptOptions())
    expect(() => {
      return searchOptionsOf(given, config)
    }).toThrow('nosuch')
  })
})
