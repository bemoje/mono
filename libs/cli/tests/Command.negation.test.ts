import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

// --no- turns a flag off, and nothing that takes a value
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

  it.each(['ext', 'cwd', 'include', 'name'])('should refuse --no- of --%s, which takes a value', (long) => {
    const refusal = [`Option --${long} takes a value and cannot be negated: --no-${long}`]
    expect(parse(`--no-${long}`).errors).toEqual(refusal)
    expect(parse(`--no-${long}=a`).errors).toEqual(refusal)
  })

  it('should keep what was given before a --no- that is refused, and read the word after it as its own', () => {
    const result = parse('--name n --no-name x')
    expect(result.opts).toMatchObject({ name: 'n' })
    expect(result.args).toEqual([['x']])
  })

  it('should show [no-] for a flag, not for a builtin one, one with an action, or what takes a value', () => {
    const help = search().setVersion('1.0.0').renderHelp({ noColor: true })
    expect(help).toContain('-n, --[no-]line-numbers')
    for (const term of ['-h, --help', '-V, --version', '-p, --print', '-e, --ext', '--name [x]']) {
      expect(help).toContain(term)
    }
  })

  it('should take --no- of a value for a word that the command does not know', () => {
    const cmd = search().setUnknownOptionsAsArguments()
    expect(cmd.parseArgv(['--no-cwd', 'a']).args).toEqual([['--no-cwd', 'a']])
    expect(cmd.parseArgv(['--no-line-numbers']).opts).toMatchObject({ lineNumbers: false })
  })

  it('should leave the name of a subcommand among the values of a list', () => {
    const root = new Command('x').addOption('-e, --ext [exts...]').addCommand('sub', (sub) => {
      return sub
    })
    expect(root.parseArgv(['--ext=a', 'sub']).name).toBe('x')
  })
})
