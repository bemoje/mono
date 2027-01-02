import type { Option } from '../src/types/Option'
import assert from 'node:assert'
import { Command } from '../src/Command'
import { asPlugin } from './helpers/asPlugin'
import { createOption } from '../src/internal/options/createOption'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { optionValuesOf } from '../src/optionValuesOf'
import { parseOptions } from '../src/parseOptions'
import { recordSource } from './helpers/recordSource'

const OPTIONS: readonly Option[] = [
  createOption('-e, --ext [exts...]'),
  createOption('-c, --cwd [dir]', { implicitValue: '.', defaultValue: 'home' }),
  createOption('--name <x>'),
  createOption('--color', { defaultValue: true }),
  createOption('--constructor [words...]'),
  createOption('--size [n]', { type: 'number', defaultValue: 1, implicitValue: 2 }),
  createOption('--ports <n...>', { type: 'number' }),
  createOption('--add [x...]', { addsToDefault: true, defaultValue: ['a', 'b'] }),
]

const CMD = new Command('x')

const values = (line: string) => {
  return optionValuesOf(parseOptions(line ? line.split(' ') : [], OPTIONS).options)
}

describe(optionValuesOf.name, () => {
  it('examples', () => {
    expect(() => {
      const { options } = parseOptions(['-e', 'ts', '-c', 'a', '-e', 'md', '--cwd', 'b'], OPTIONS)
      assert.deepStrictEqual(optionValuesOf(options), { ext: ['ts', 'md'], cwd: 'b' }, 'later')
    }).not.toThrow()
  })

  it('should have only what is given: no default, no value of a source', () => {
    expect(values('')).toEqual({})
  })

  it('should give a flag true, and false when turned off, the later one winning', () => {
    expect(values('--color')).toEqual({ color: true })
    expect(values('--color --no-color')).toEqual({ color: false })
    expect(values('--no-color --color')).toEqual({ color: true })
  })

  it('should give one value, its implicit value without one, the later one winning', () => {
    expect(values('-c a --cwd b')).toEqual({ cwd: 'b' })
    expect(values('-c a -c')).toEqual({ cwd: '.' })
  })

  it('should add to a list, which is empty for an option without values', () => {
    expect(values('-e a b -e c -e')).toEqual({ ext: ['a', 'b', 'c'] })
    expect(values('-e')).toEqual({ ext: [] })
  })

  it('should hold an option named as a property of every object', () => {
    expect(values('--constructor a')).toEqual({ constructor: ['a'] })
  })

  it('should leave out one value that has neither a value nor an implicit value', () => {
    const [, , name] = OPTIONS
    expect(optionValuesOf([{ option: name, rawName: '--name', isNegated: false, values: [] }])).toEqual({})
  })

  it('should give numbers for the words of a number option, also of a list', () => {
    expect(values('--size 3.50 --ports 1 2 --ports=3')).toEqual({ size: 3.5, ports: [1, 2, 3] })
    expect(values('--size')).toEqual({ size: 2 })
  })

  it('should have an option with a value that is turned off as undefined, the later one winning', () => {
    expect(values('-c a --no-cwd')).toEqual({ cwd: undefined })
    expect(Object.keys(values('--no-cwd'))).toEqual(['cwd'])
    expect(values('--no-cwd -c')).toEqual({ cwd: '.' })
  })

  describe('with defaultsOf', () => {
    const filled = (line: string) => {
      const defaultsOf = { cmd: CMD, options: OPTIONS }
      return optionValuesOf(parseOptions(line ? line.split(' ') : [], OPTIONS).options, { defaultsOf })
    }

    it('should fill in what is not given', () => {
      expect(filled('')).toEqual({
        ext: [],
        cwd: 'home',
        color: true,
        constructor: [],
        size: 1,
        add: ['a', 'b'],
      })
    })

    it('should leave an option that is turned off without its default', () => {
      expect(filled('--no-cwd --no-size --no-color')).toMatchObject({
        cwd: undefined,
        size: undefined,
        color: false,
      })
    })

    it('should replace the default of a list, and come after it in a list that adds, each value once', () => {
      expect(filled('-e c --add c b c')).toMatchObject({ ext: ['c'], add: ['a', 'b', 'c'] })
    })

    it('should fill in no default of an option that is not among them', () => {
      const { options } = parseOptions(['--add', 'c'], OPTIONS)
      expect(optionValuesOf(options, { defaultsOf: { cmd: CMD, options: [] } })).toEqual({ add: ['c'] })
    })

    it('should fill in what the sources of the command answer, and add it to a list that adds', () => {
      const cmd = new Command('x').use(asPlugin(recordSource('config', { cwd: 'there', add: ['c'] })))
      const { options } = parseOptions(['--add', 'd'], OPTIONS)
      expect(optionValuesOf(options, { defaultsOf: { cmd, options: OPTIONS } })).toMatchObject({
        cwd: 'there',
        add: ['a', 'b', 'c', 'd'],
      })
    })

    it('should throw for one whose value cannot be used', () => {
      const cmd = new Command('x').use(asPlugin(recordSource('config', { size: 'x' })))
      expect(() => {
        return optionValuesOf([], { defaultsOf: { cmd, options: OPTIONS } })
      }).toThrow('Invalid option value --size [n] from config: Got `x`. Expected a number.')
    })
  })
})
