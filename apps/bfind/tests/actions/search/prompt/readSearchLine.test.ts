import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { readSearchLine } from '../../../../src/actions/search/prompt/readSearchLine'
import { createSearchCommand } from '../../../../src/actions/search/createSearchCommand'

describe(readSearchLine.name, () => {
  const { options } = createSearchCommand()
  const valuesOf = (line: string) => {
    return optionValuesOf(readSearchLine(line, options))
  }

  it('should read the words without an option as globs of the path', () => {
    expect(valuesOf(`src -t 'a b' -n index`)).toEqual({
      filepath: ['src', 'index'],
      text: ['a b'],
      lineNumbers: true,
    })
    expect(valuesOf('')).toEqual({})
  })

  it('should take an option only as a word of its own or with its value', () => {
    expect(valuesOf('-tname --nosuch -- --text=-x')).toEqual({
      filepath: ['-tname', '--nosuch', '--'],
      text: ['-x'],
    })
  })

  it('should throw for a quote that is not closed', () => {
    expect(() => {
      return valuesOf(`-f 'a`)
    }).toThrow(`The quote that starts 'a is not closed.`)
  })

  it('should throw for what is wrong with each option that is', () => {
    expect(() => {
      return valuesOf('--clip x src')
    }).toThrow('Invalid option value --clip <paths|command>')
    expect(() => {
      return valuesOf('--clip x --clip')
    }).toThrow(/Invalid option value.*\nOption --clip requires a value/)
  })
})
