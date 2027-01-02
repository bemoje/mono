import { Command } from '../src/Command'
import { asPlugin } from './helpers/asPlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { recordSource } from './helpers/recordSource'

describe(`${Command.name} a list that adds to its default`, () => {
  const cli = () => {
    return new Command('x')
      .addOption('--ignore [globs...]', { addsToDefault: true, defaultValue: ['a', 'b'] })
      .addOption('--only [globs...]', { defaultValue: ['a'] })
      .addOption('--port <ports...>', { type: 'number', required: false, addsToDefault: true, defaultValue: [1] })
      .addOption('--more [globs...]', { addsToDefault: true })
  }
  const parse = (...words: string[]) => {
    return cli().parseArgv(words).opts
  }

  it('should have its default when nothing is given', () => {
    expect(parse()).toMatchObject({ ignore: ['a', 'b'], port: [1], more: [] })
  })

  it('should have what is given after its default, no value twice', () => {
    expect(parse('--ignore', 'c', 'a', 'c', '--port', '2', '1.0', '--more', 'x', 'x')).toMatchObject({
      ignore: ['a', 'b', 'c'],
      port: [1, 2],
      more: ['x'],
    })
  })

  it('should have what is given alone without a default', () => {
    const tags = new Command('x').addOption('--tag <tags...>', { required: false, addsToDefault: true })
    expect(tags.parseArgv(['--tag', 'a', 'a', 'b']).opts.tag).toEqual(['a', 'b'])
    expect(tags.parseArgv([]).opts.tag).toBeUndefined()
  })

  it('should add what a source answers, also to what is given', () => {
    const sourced = () => {
      return cli().use(asPlugin(recordSource('config', { ignore: ['c', 'a'] })))
    }
    expect(sourced().parseArgv([]).opts.ignore).toEqual(['a', 'b', 'c'])
    expect(sourced().parseArgv(['--ignore', 'd']).opts.ignore).toEqual(['a', 'b', 'c', 'd'])
  })

  it('should add what is given to the answer of a source that replaces the default', () => {
    const cmd = cli().use(asPlugin(recordSource('config', { ignore: ['c'] }, { replacesDefault: true })))
    expect(cmd.parseArgv(['--ignore', 'd']).opts.ignore).toEqual(['c', 'd'])
  })

  it('should replace the default of a list that does not add', () => {
    expect(parse('--only', 'b').only).toEqual(['b'])
  })

  it('should say in the help that it adds, and cut a long default short', () => {
    const help = new Command('x')
      .addOption('--ignore [g...]', { addsToDefault: true, defaultValue: ['a', 'b', 'c', 'd', 'e', 'f'] })
      .setHelpSettings({ helpWidth: 120 })
      .renderHelp({ noColor: true })
    expect(help).toContain('(default: [a,b,c,d,e,...], adds to the default)')
  })
})
