import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { parseOptionFlags } from '../src/parseOptionFlags'

describe(parseOptionFlags.name, () => {
  it('should parse a boolean flag', () => {
    const result = parseOptionFlags('-v, --verbose')
    expect(result).toEqual({ short: 'v', long: 'verbose', name: 'verbose', argName: undefined })
  })

  it('should keep the capitals of a long flag in the name, and type it so', () => {
    const { name } = parseOptionFlags('--include-PATH')
    expect(name).toBe('includePATH')
    expectTypeOf(name).toEqualTypeOf<'includePATH'>()
  })

  it('should parse an option without a short flag', () => {
    expect(parseOptionFlags('--no-files')).toEqual({
      short: undefined,
      long: 'no-files',
      name: 'noFiles',
      argName: undefined,
    })
    expect(parseOptionFlags('--dir [path]')).toEqual({
      short: undefined,
      long: 'dir',
      name: 'dir',
      argName: 'path',
    })
  })

  it('should parse a required string option', () => {
    const result = parseOptionFlags('-f, --file <path>')
    expect(result).toEqual({ short: 'f', long: 'file', name: 'file', argName: 'path' })
  })

  it('should parse an optional string option', () => {
    const result = parseOptionFlags('-o, --output [path]')
    expect(result).toEqual({ short: 'o', long: 'output', name: 'output', argName: 'path' })
  })

  it('should parse a required variadic option', () => {
    const result = parseOptionFlags('-i, --include <patterns...>')
    expect(result).toEqual({ short: 'i', long: 'include', name: 'include', argName: 'patterns' })
  })

  it('should parse an optional variadic option', () => {
    const result = parseOptionFlags('-e, --exclude [patterns...]')
    expect(result).toEqual({ short: 'e', long: 'exclude', name: 'exclude', argName: 'patterns' })
  })

  it('should camelCase hyphenated long names', () => {
    const result = parseOptionFlags('-n, --no-color')
    expect(result).toEqual({ short: 'n', long: 'no-color', name: 'noColor', argName: undefined })
  })

  it('should camelCase multi-hyphenated long names', () => {
    const result = parseOptionFlags('-s, --some-long-name <val>')
    expect(result).toEqual({ short: 's', long: 'some-long-name', name: 'someLongName', argName: 'val' })
  })

  it('should throw for a long name with a dash that is not between two words', () => {
    for (const flags of ['--a--b', '--a---b', '--a-', '--no-', '-x, --a- <v>', '-x, --a--b [v...]']) {
      expect(() => {
        return parseOptionFlags(flags as never)
      }, flags).toThrow(`Invalid option format: ${flags}`)
    }
  })

  it('should take digits and underscores in the words of a long name', () => {
    expect(parseOptionFlags('--a_b-1c-_d' as never)).toMatchObject({ long: 'a_b-1c-_d', name: 'a_b1c_d' })
  })

  it('should throw for invalid option format', () => {
    expect(() => {
      return parseOptionFlags('-v --verbose' as never)
    }).toThrow('Invalid option format')
    expect(() => {
      return parseOptionFlags('invalid' as never)
    }).toThrow('Invalid option format')
  })
})
