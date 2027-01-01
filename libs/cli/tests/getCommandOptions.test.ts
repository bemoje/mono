import type { ICommand } from '../src/types/ICommand'
import type { Option } from '../src/types/Option'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCommandOptions } from '../src/getCommandOptions'
import { it } from 'vitest'

function option(short: string, long: string, overrides: Partial<Option> = {}): Option {
  return { type: 'boolean', flags: `-${short}, --${long}`, short, long, name: long, ...overrides }
}

function command(options: Option[], parent?: ICommand): ICommand {
  const empty = { aliases: [], examples: [], arguments: [], optionOverrides: [], valueSources: [], commands: {} }
  return { ...empty, name: 'c', description: '', options, parent }
}

describe(getCommandOptions.name, () => {
  it('should give the options of a command without a parent as they are', () => {
    const a = option('a', 'all')
    const b = option('b', 'bare')
    expect(getCommandOptions(command([a, b]))).toEqual([a, b])
  })

  it('should give the options of the ancestors first, the root first', () => {
    const root = command([option('a', 'all')])
    const sub = command([option('b', 'bare')], root)
    const leaf = command([option('c', 'core')], sub)
    expect(
      getCommandOptions(leaf).map((o) => {
        return o.name
      })
    ).toEqual(['all', 'bare', 'core'])
  })

  it('should let the nearer of two options that are not built-in replace the other', () => {
    const root = command([option('a', 'all'), option('x', 'extra')])
    const mine = option('b', 'all')
    const taker = option('x', 'other')
    const options = getCommandOptions(command([mine, taker], root))
    expect(
      options.map((o) => {
        return o.flags
      })
    ).toEqual(['--extra', '-b, --all', '-x, --other'])
  })

  it('should not change the option of the ancestor that loses its short flag', () => {
    const help = option('h', 'help', { builtin: true })
    const root = command([help])
    const options = getCommandOptions(command([option('h', 'host')], root))
    expect(
      options.map((o) => {
        return o.flags
      })
    ).toEqual(['--help', '-h, --host'])
    expect(options[0].short).toBeUndefined()
    expect(options[0].builtin).toBe(true)
    expect(help.flags).toBe('-h, --help')
  })

  it('should leave a built-in without a short flag as it is', () => {
    const help = option('h', 'help', { builtin: true, short: undefined, flags: '--help' })
    const root = command([option('a', 'all')])
    expect(getCommandOptions(command([help], root))[1]).toBe(help)
  })
})
