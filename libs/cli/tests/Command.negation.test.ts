import { Command } from '../src/Command'
import { asPlugin } from './helpers/asPlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import { recordSource } from './helpers/recordSource'

// --no- turns off a flag, and an option that takes an implicit value
describe(`${Command.name} negation`, () => {
  const search = () => {
    return new Command('search')
      .addOption('-e, --ext [exts...]', { defaultValue: ['d'] })
      .addOption('-c, --cwd [dir]', { implicitValue: '.' })
      .addOption('--include [globs...]')
      .addOption('--name [x]')
      .addOption('-n, --line-numbers')
      .addOption('-p, --print', { action: () => {} })
      .addArgument('[words...]')
  }

  const parse = (line: string) => {
    return search().parseArgv(line.split(' '))
  }

  it.each(['ext', 'include', 'name'])('should refuse --no- of --%s, which takes a value', (long) => {
    const refusal = [`Option --${long} takes a value and cannot be negated: --no-${long}`]
    expect(parse(`--no-${long}`).errors).toEqual(refusal)
    expect(parse(`--no-${long}=a`).errors).toEqual(refusal)
  })

  it('should keep what was given before a --no- that is refused, and read the word after it as its own', () => {
    const result = parse('--name n --no-name x')
    expect(result.opts).toMatchObject({ name: 'n' })
    expect(result.args).toEqual([['x']])
  })

  it('should say in the help how an option is turned off, not of one that only does something', () => {
    const help = search().setVersion('1.0.0').renderHelp({ noColor: true })
    expect(help.match(/negate: [^,)]+/g)).toEqual(['negate: --no-cwd', 'negate: --no-line-numbers'])
  })

  it('should take --no- of a value for a word that the command does not know', () => {
    const cmd = search().setUnknownOptionsAsArguments()
    expect(cmd.parseArgv(['--no-name', 'a']).args).toEqual([['--no-name', 'a']])
    expect(cmd.parseArgv(['--no-line-numbers']).opts).toMatchObject({ lineNumbers: false })
  })

  it('should leave the name of a subcommand among the values of a list', () => {
    const root = new Command('x').addOption('-e, --ext [exts...]').addCommand('sub', (sub) => {
      return sub
    })
    expect(root.parseArgv(['--ext=a', 'sub']).name).toBe('x')
  })
})

describe(`${Command.name} negation of an option with an implicit value`, () => {
  const action = vi.fn()
  const cli = () => {
    return new Command('x')
      .addOption('--open [launch]', { defaultValue: 'code', implicitValue: '' })
      .addOption('--log [file]', { implicitValue: 'x.log', action })
      .addArgument('[word]')
  }
  const parse = (...words: string[]) => {
    return cli().parseArgv(words)
  }

  it('should leave the option without a value, its default and the value of a source too', () => {
    const sourced = cli().use(asPlugin(recordSource('config', { open: 'vim' })))
    expect(sourced.parseArgv(['--no-open']).opts).toEqual({})
    expect(sourced.parseArgv(['--no-open']).errors).toBeUndefined()
  })

  it('should let the later one win', () => {
    expect(parse('--open', 'a', '--no-open').opts).toEqual({})
    expect(parse('--no-open', '--open').opts).toEqual({ open: '' })
  })

  it('should take no value: the word after it is its own, and one with = is an error', () => {
    expect(parse('--no-open', 'a').args).toEqual(['a'])
    expect(parse('--no-open=a').errors).toEqual(['Option --no-open does not take a value: --no-open=a'])
  })

  it('should not run the action of the option', () => {
    expect(parse('--no-log').optionAction).toBeUndefined()
    expect(parse('--log').optionAction?.name).toBe('log')
  })

  it('should say so in the help', () => {
    const help = cli().renderHelp({ noColor: true })
    expect(help).toContain('negate: --no-open')
    expect(help).not.toContain('--no-log')
  })
})
