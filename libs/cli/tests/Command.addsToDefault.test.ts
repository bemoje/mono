import { Command } from '../src/Command'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(`${Command.name} a list that adds to its default`, () => {
  const cli = () => {
    return new Command('x')
      .addOption('--ignore [globs...]', { addsToDefault: true, defaultValue: ['a', 'b'], env: 'IGNORE' })
      .addOption('--only [globs...]', { defaultValue: ['a'] })
      .addOption('--port <ports...>', { type: 'number', required: false, addsToDefault: true, defaultValue: [1] })
      .addOption('--more [globs...]', { addsToDefault: true })
  }
  const parse = (...words: string[]) => {
    return cli().parseArgv(words).opts
  }

  afterEach(() => {
    vi.unstubAllEnvs()
  })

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

  it('should add the environment, unless the command line has the option', () => {
    vi.stubEnv('IGNORE', 'c,a')
    expect(parse().ignore).toEqual(['a', 'b', 'c'])
    expect(parse('--ignore', 'd').ignore).toEqual(['a', 'b', 'd'])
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
