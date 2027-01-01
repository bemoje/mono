import type { Option } from '../src/types/Option'
import assert from 'node:assert'
import { createOption } from '../src/lib/internal/createOption'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { optionValuesOf } from '../src/optionValuesOf'
import { readOptions } from '../src/readOptions'

const OPTIONS: readonly Option[] = [
  createOption('-e, --ext [exts...]'),
  createOption('-c, --cwd [dir]', { implicitValue: '.', defaultValue: 'home', env: 'CWD' }),
  createOption('--name <x>'),
  createOption('--color', { defaultValue: true }),
  createOption('--constructor [words...]'),
]

const values = (line: string) => {
  return optionValuesOf(readOptions(line ? line.split(' ') : [], OPTIONS).given)
}

describe(optionValuesOf.name, () => {
  it('examples', () => {
    expect(() => {
      const { given } = readOptions(['-e', 'ts', '-c', 'a', '-e', 'md', '--cwd', 'b'], OPTIONS)
      assert.deepStrictEqual(optionValuesOf(given), { ext: ['ts', 'md'], cwd: 'b' }, 'later')
    }).not.toThrow()
  })

  it('should have only what is given: no default, no environment', () => {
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
})
