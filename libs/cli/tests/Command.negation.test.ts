import { Command } from '../src/Command'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

// how an option that takes a value is undone by --no-
describe(`${Command.name} negation of options that take a value`, () => {
  const search = () => {
    return new Command('search')
      .addOption('-e, --ext [exts...]', { negate: true, env: 'SEARCH_EXT' })
      .addOption('-c, --cwd [dir]', { negate: true, implicitValue: '.', defaultValue: 'home' })
      .addOption('--name <x>', { negate: true })
      .addOption('--save <name>', { negate: true, required: false, action: () => {} })
      .addArgument('[words...]')
  }

  const parse = (line: string) => {
    return search().parseArgv(line.split(' '))
  }

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('should let the default of one value hold again', () => {
    expect(parse('--cwd a --no-cwd --name n').opts).toEqual({ cwd: 'home', ext: [], name: 'n' })
  })

  it('should report a required option that is undone as missing', () => {
    expect(parse('--name n --no-name').errors).toEqual(['Missing option --name <x>'])
  })

  it('should take no value for --no- of one value: a word after it is a word of its own', () => {
    const result = parse('--name n --no-cwd x')
    expect(result.args).toEqual([['x']])
    expect(result.errors).toBeUndefined()
    expect(parse('--name n --no-cwd=x').errors).toEqual(['Option --no-cwd does not take a value: --no-cwd=x'])
  })

  it('should take values out of a list, and let its default and environment hold when none is left', () => {
    expect(parse('--name n -e a b --no-ext a').opts.ext).toEqual(['b'])
    expect(parse('--name n -e a --no-ext').opts.ext).toEqual([])
    vi.stubEnv('SEARCH_EXT', 'md')
    expect(parse('--name n -e a --no-ext a').opts.ext).toEqual(['md'])
    expect(parse('--name n --no-ext md').opts.ext).toEqual(['md'])
    expect(parse('--name n -e a').opts.ext).toEqual(['a'])
  })

  it('should not run the action of an option that is undone', () => {
    expect(parse('--name n --save s').optionAction?.name).toBe('save')
    expect(parse('--name n --save s --no-save').optionAction).toBeUndefined()
  })

  it('should show [no-] in the help of an option that takes a value', () => {
    const help = search().renderHelp({ noColor: true })
    expect(help).toContain('-e, --[no-]ext [exts...]')
    expect(help).toContain('--[no-]name <x>')
  })

  it('should leave the name of a subcommand among the words of --no- of a list', () => {
    const root = new Command('x')
      .addOption('-e, --ext [exts...]', { negate: true })
      .addOption('-c, --cwd [dir]', { negate: true })
      .addCommand('sub', (sub) => {
        return sub
      })
    for (const line of ['--no-ext a sub', '--no-ext=a sub', '--ext=a sub']) {
      expect(root.parseArgv(line.split(' ')).name, line).toBe('x')
    }
    for (const line of ['--no-cwd sub', '--cwd a sub', '--no-ext -c a sub']) {
      expect(root.parseArgv(line.split(' ')).name, line).toBe('sub')
    }
  })

  it('should take --no- of a negatable value for one the command knows', () => {
    const cmd = search().setUnknownOptionsAsArguments()
    expect(cmd.parseArgv(['--no-cwd', '--no-ext', 'a', '--name', 'n']).argv).not.toContain('--')
  })

  it('should take --no- of a value without negate for one the command does not know', () => {
    const cmd = new Command('x').addOption('--cwd [dir]').addArgument('[words...]')
    expect(cmd.setUnknownOptionsAsArguments().parseArgv(['--no-cwd']).args).toEqual([['--no-cwd']])
  })
})
