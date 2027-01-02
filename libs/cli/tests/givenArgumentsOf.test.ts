import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { givenArgumentsOf } from '../src/givenArgumentsOf'
import { isConfigurable } from '../src/isConfigurable'
import { it } from 'vitest'
import { optionValuesOf } from '../src/optionValuesOf'

const cmd = new Command('find').addArgument('[literal...]', { description: 'Texts.' })

describe(givenArgumentsOf.name, () => {
  it('should give the words as one entry, named as the first argument is', () => {
    expect(optionValuesOf(givenArgumentsOf(cmd, ['a', 'b']))).toEqual({ literal: ['a', 'b'] })
  })

  it('should give one that no config or variable can set', () => {
    const [{ option }] = givenArgumentsOf(cmd, ['a'])
    expect([option.isArgument, isConfigurable(option), option.flags]).toEqual([true, false, '[literal...]'])
  })

  it('should give nothing of no words, nor for a command that takes no argument', () => {
    expect(givenArgumentsOf(cmd, [])).toEqual([])
    expect(givenArgumentsOf(new Command('x'), ['a'])).toEqual([])
  })

  it('should be read as arguments after those typed, where an input transform brings them', () => {
    const transforming = new Command('find')
      .addOption('-n, --num')
      .addArgument('[literal...]')
      .use((own, pluginBuilder) => {
        pluginBuilder.transformInput((given, taking) => {
          return [...given, ...givenArgumentsOf(taking, ['kept'])]
        })
        return own
      })
    const result = transforming.parseArgv(['typed', '-n'])
    expect([result.args, result.opts, result.errors]).toEqual([[['typed', 'kept']], { num: true }, undefined])
  })
})
