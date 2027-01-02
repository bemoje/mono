import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { readSearchLine } from '../../../../src/actions/search/prompt/readSearchLine'
import { commandWithSearchOptions } from '../../../helpers/searchOptions'
import { promptOptionsOf } from '../../../../src/actions/search/promptOptionsOf'

describe(readSearchLine.name, () => {
  const cmd = commandWithSearchOptions()
  const valuesOf = (line: string) => {
    const { options, args } = readSearchLine(line, { cmd, options: promptOptionsOf(cmd) })
    return { globs: args, ...optionValuesOf(options) }
  }

  it('should read the words without an option as globs of the argument', () => {
    expect(valuesOf(`src -t 'a b' -n index`)).toEqual({
      globs: ['src', 'index'],
      contentRegex: ['a b'],
      lineNumbers: true,
    })
    expect(valuesOf('')).toEqual({ globs: [] })
  })

  it('should take an option only as a word of its own or with its value', () => {
    expect(valuesOf('-tname --nosuch -- --content-regex=-x')).toEqual({
      globs: ['-tname', '--nosuch', '--'],
      contentRegex: ['-x'],
    })
  })

  it('should say what to write for an option that is gone', () => {
    for (const line of ['-f src', 'src --text=a', '-b x', '-e ts -f src', '-t a --text=b', '-g a -b']) {
      expect(() => {
        return valuesOf(line)
      }, line).toThrow(/For -f|Write -t or --content-regex|For -b/)
    }
  })

  it('should throw for a quote that is not closed', () => {
    expect(() => {
      return valuesOf(`-g 'a`)
    }).toThrow(`The quote that starts 'a is not closed.`)
  })

  it('should throw for what is wrong with each option that is', () => {
    expect(() => {
      return valuesOf('--clip x src')
    }).toThrow('Invalid option value --clip [paths|command]')
    expect(() => {
      return valuesOf('--clip x --clip y')
    }).toThrow(/Invalid option value.*\nInvalid option value/)
  })
})
