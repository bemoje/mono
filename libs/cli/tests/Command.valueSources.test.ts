import { Command } from '../src/Command'
import { asPlugin } from './helpers/asPlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { recordSource } from './helpers/recordSource'

describe('addValueSource', () => {
  const cli = () => {
    return new Command('x')
      .addOption('--out [dir]', { defaultValue: 'dist' })
      .addOption('--port <n>', { type: 'number' })
      .addOption('-v, --verbose')
  }

  it('should return the plugin builder, and keep the sources of the command in their order', () => {
    const [first, second] = [recordSource('first', {}), recordSource('second', {})]
    const cmd = cli().use((own, pluginBuilder) => {
      expect(pluginBuilder.addValueSource(first).addValueSource(second)).toBe(pluginBuilder)
      return own
    })
    expect(cmd.valueSources).toEqual([first, second])
  })

  it('should give a value that is not typed the answer, over the default of the developer', () => {
    const cmd = cli().use(asPlugin(recordSource('config', { out: 'lib', port: 80, verbose: true })))
    expect(cmd.parseArgv([]).opts).toEqual({ out: 'lib', port: 80, verbose: true })
    expect(cmd.parseArgv(['--out', 'o', '--port', '81', '--no-verbose']).opts).toEqual({
      out: 'o',
      port: 81,
      verbose: false,
    })
  })

  it('should meet a required option, and leave a builtin one as it is', () => {
    const cmd = new Command('x')
      .addOption('--token <v>')
      .use(asPlugin(recordSource('config', { token: 't' })))
      .use(asPlugin(recordSource('other', {})))
    const { errors, opts, optionAction } = cmd.parseArgv([])
    expect({ errors, opts, optionAction }).toEqual({
      errors: undefined,
      opts: { token: 't' },
      optionAction: undefined,
    })
  })

  it('should say which option and source a wrong answer is of, and leave the option without a value', () => {
    const cmd = cli()
      .addOption('--token <v>', { choices: ['a'] })
      .addOption('--tag [t...]', { addsToDefault: true, choices: ['a'] })
      .use(asPlugin(recordSource('config', { port: 'x', token: 'b', tag: ['b'] })))
    const result = cmd.parseArgv(['--tag', 'a'])
    expect(result.errors).toEqual([
      'Invalid option value --port <n> from config: Got `x`. Expected a number.',
      'Invalid option value --token <v> from config: Got `b`. Accepted values: [`a`]',
      'Invalid option value --tag [t...] from config: Got `b`. Accepted values: [`a`]',
    ])
    expect(result.opts).toEqual({ out: 'dist' })
  })

  it('should ask the option about a value of a source, and not about a typed one', () => {
    const assertSourceValue = (value: unknown) => {
      if (Number(value) < 0) {
        throw new Error('No number below zero.')
      }
    }
    const cmd = new Command('x')
      .addOption('--depth <n>', { type: 'number', required: false, assertSourceValue })
      .use(asPlugin(recordSource('config', { depth: -3 })))
    expect(cmd.parseArgv([]).errors).toEqual([
      'Invalid option value --depth <n> from config: No number below zero.',
    ])
    expect(cmd.parseArgv(['--depth=-3']).opts).toEqual({ depth: -3 })
  })

  it('should not ask for an option that is typed and does not add', () => {
    const cmd = cli().use(asPlugin(recordSource('config', { port: 'x' })))
    expect(cmd.parseArgv(['--port', '1']).errors).toBeUndefined()
  })

  it('should hold on the commands below it, and not beside it', () => {
    const root = new Command('x')
      .addCommand('one', (one) => {
        return one.use(asPlugin(recordSource('config', { out: 'one' }))).addCommand('deep')
      })
      .addCommand('two')
      .addOption('--out <dir>', { required: false })
    expect(root.parseArgv(['one', 'deep']).opts).toEqual({ out: 'one' })
    expect(root.parseArgv(['two']).opts).toEqual({})
  })
})
