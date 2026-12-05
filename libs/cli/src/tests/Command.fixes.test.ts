import { Command } from '../Command'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

// The command of the trial that found the first of these bugs
function wowCool() {
  return new Command('wowCool')
    .addArgument('<arg1>')
    .addArgument('<arg2>')
    .addArgument('[variadicArgs...]')
    .addOption('-o, --optional-arg <n>')
    .addOption('-f, --force')
}

describe(`${Command.name} parsing fixes`, () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
  })

  describe('a value given with =', () => {
    it('should take --kebab-name=value like --kebab-name value', () => {
      const result = wowCool().parseArgv(['a', 'b', '--optional-arg=3'])
      expect(result.errors).toBeUndefined()
      expect(result.opts).toEqual({ optionalArg: '3' })
    })

    it('should take -s=value like -s value', () => {
      const result = wowCool().parseArgv(['a', 'b', '-o=3'])
      expect(result.errors).toBeUndefined()
      expect(result.opts).toEqual({ optionalArg: '3' })
    })

    it('should take -s=value at the end of a cluster', () => {
      const result = wowCool().parseArgv(['a', 'b', '-fo=3'])
      expect(result.errors).toBeUndefined()
      expect(result.opts).toEqual({ optionalArg: '3', force: true })
    })

    it('should take a value written right after a short flag, -s3, like -s 3', () => {
      const result = wowCool().parseArgv(['a', 'b', '-o3'])
      expect(result.errors).toBeUndefined()
      expect(result.opts).toEqual({ optionalArg: '3' })
    })

    it('should check choices of a value given with =', () => {
      const cmd = new Command('x').addOption('-m, --run-mode <m>', { choices: ['a', 'b'], defaultValue: 'a' })
      expect(cmd.parseArgv(['--run-mode=b']).opts.runMode).toBe('b')
      expect(cmd.parseArgv(['--run-mode=c']).errors).toEqual([
        'Invalid option value -m, --run-mode <m>: Got `c`. Accepted values: [`a`,`b`]',
      ])
    })

    it('should report a value given with = to a boolean flag', () => {
      const result = wowCool().parseArgv(['a', 'b', '-o', '1', '--force=yes'])
      expect(result.errors).toEqual(['Option --force does not take a value: --force=yes'])
      expect(result.opts).toEqual({ optionalArg: '1' })
    })
  })

  describe('an option that takes a value, given without one', () => {
    it('should report it at the end of argv', () => {
      const result = wowCool().parseArgv(['a', 'b', '--optional-arg'])
      expect(result.errors).toEqual(['Option --optional-arg requires a value'])
      expect(result.opts).toEqual({})
    })

    it('should report it when the next word is another flag, and still take that flag', () => {
      const result = wowCool().parseArgv(['a', 'b', '--optional-arg', '-f'])
      expect(result.errors).toEqual(['Option --optional-arg requires a value'])
      expect(result.opts).toEqual({ force: true })
    })

    it('should report it for a short flag, alone and at the end of a cluster', () => {
      expect(wowCool().parseArgv(['a', 'b', '-o']).errors).toEqual(['Option --optional-arg requires a value'])
      const result = wowCool().parseArgv(['a', 'b', '-fo', '--', 'c'])
      expect(result.errors).toEqual(['Option --optional-arg requires a value'])
      expect(result.opts).toEqual({ force: true })
      expect(result.args).toEqual(['a', 'b', ['c']])
    })

    it('should report it for an optional [value] option, which is never typed as boolean', () => {
      const result = new Command('x').addOption('-o, --out [path]').parseArgv(['--out'])
      expect(result.errors).toEqual(['Option --out requires a value'])
      expect(result.opts).toEqual({})
    })

    it('should report it for a required variadic option', () => {
      const result = new Command('x').addOption('-i, --include <globs...>').parseArgv(['-i'])
      expect(result.errors).toEqual(['Option --include requires a value'])
    })

    it('should take a negative number, a lone dash and an empty string as a value', () => {
      expect(wowCool().parseArgv(['a', 'b', '-o', '-3']).opts).toEqual({ optionalArg: '-3' })
      expect(wowCool().parseArgv(['a', 'b', '-o', '-2.5']).opts).toEqual({ optionalArg: '-2.5' })
      expect(wowCool().parseArgv(['a', 'b', '-o', '-']).opts).toEqual({ optionalArg: '-' })
      expect(wowCool().parseArgv(['a', 'b', '-o', '']).opts).toEqual({ optionalArg: '' })
      expect(wowCool().parseArgv(['a', 'b', '-o=-f']).opts).toEqual({ optionalArg: '-f' })
    })
  })

  describe('a required <value> option that is not given', () => {
    afterEach(() => {
      delete process.env.ZZ_CLI_TEST_TOKEN
    })

    it('should be a validation error', () => {
      const result = wowCool().parseArgv(['a', 'b'])
      expect(result.errors).toEqual(['Missing option -o, --optional-arg <n>'])
    })

    it('should be a validation error for a required variadic option', () => {
      const result = new Command('x').addOption('-i, --include <globs...>').parseArgv([])
      expect(result.errors).toEqual(['Missing option -i, --include <globs...>'])
    })

    it('should not be an error when it has a default value or an environment value', () => {
      expect(
        new Command('x').addOption('-t, --token <v>', { defaultValue: 'd' }).parseArgv([]).errors
      ).toBeUndefined()
      process.env.ZZ_CLI_TEST_TOKEN = 'from-env'
      const result = new Command('x').addOption('-t, --token <v>', { env: 'ZZ_CLI_TEST_TOKEN' }).parseArgv([])
      expect(result.errors).toBeUndefined()
      expect(result.opts).toEqual({ token: 'from-env' })
    })

    it('should be an error when its environment variable is not set', () => {
      const result = new Command('x').addOption('-t, --token <v>', { env: 'ZZ_CLI_TEST_TOKEN' }).parseArgv([])
      expect(result.errors).toEqual(['Missing option -t, --token <v>'])
    })

    it('should type an option with an environment variable as a string, not as a boolean flag', () => {
      const cmd = new Command('x').addOption('-t, --token <v>', { env: 'ZZ_CLI_TEST_TOKEN' })
      expectTypeOf(cmd.parseArgv([]).opts.token).toEqualTypeOf<string>()
    })

    it('should let a given value win over the default and the environment value', () => {
      process.env.ZZ_CLI_TEST_TOKEN = 'from-env'
      const cmd = new Command('x')
        .addOption('-t, --token <v>', { env: 'ZZ_CLI_TEST_TOKEN' })
        .addOption('-o, --out [p]', { defaultValue: 'd' })
      expect(cmd.parseArgv(['-t', 'given', '-o', 'g']).opts).toEqual({ token: 'given', out: 'g' })
    })

    it('should still run --help', async () => {
      const result = wowCool().parseArgv(['-h'])
      expect(result.hooks.map((h) => h.name)).toEqual(['help'])
      await result.execute()
      expect(process.exitCode).toBeUndefined()
    })
  })

  describe('a built-in option replaced by an option of the same long name', () => {
    it('should let a user option --debug replace the built-in -D, --debug and its hook', async () => {
      const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {})
      const cmd = new Command('x')
        .addOption('-d, --debug', { description: 'mine' })
        .setAction((opts) => opts.debug)
      expect(cmd.options.filter((o) => o.long === 'debug')).toHaveLength(1)
      const result = cmd.parseArgv(['-d'])
      expect(result.errors).toBeUndefined()
      expect(result.hooks).toEqual([])
      expect(await result.execute()).toBe(true)
      expect(debugSpy).not.toHaveBeenCalled()
      expect(cmd.parseArgv(['-D']).errors).toEqual(['Unknown option -D'])
    })

    it('should type a replacing non-boolean --debug as its own type', () => {
      const cmd = new Command('x').addOption('-l, --debug <level>')
      expectTypeOf(cmd.parseArgv([]).opts.debug).toEqualTypeOf<string>()
      expect(cmd.parseArgv(['--debug', 'trace']).opts.debug).toBe('trace')
    })

    it('should let --help and --version be replaced too', () => {
      const cmd = new Command('x').setVersion('1.0.0').addOption('-v, --version <v>').addOption('-H, --help')
      const result = cmd.parseArgv(['--version', '2', '--help'])
      expect(result.errors).toBeUndefined()
      expect(result.hooks).toEqual([])
      expect(result.opts).toEqual({ version: '2', help: true })
    })

    it('should let a user option take a built-in short flag; the built-in keeps its long name', () => {
      const cmd = new Command('x').addOption('-h, --host <addr>', { defaultValue: 'localhost' })
      const help = cmd.options.find((o) => o.long === 'help')!
      expect(help.short).toBeUndefined()
      expect(help.flags).toBe('--help')
      expect(cmd.parseArgv(['-h', 'example.org']).opts).toEqual({ host: 'example.org' })
      expect(cmd.parseArgv(['--help']).hooks.map((h) => h.name)).toEqual(['help'])
      expect(cmd.renderHelp({ noColor: true })).toContain('--help')
    })

    it('should not change the built-in of the parent when a subcommand replaces it', () => {
      const root = new Command('x')
      root.command('sub').addOption('-d, --debug')
      expect(root.options.find((o) => o.long === 'debug')?.short).toBe('D')
      expect(root.parseArgv(['-D']).hooks.map((h) => h.name)).toEqual(['debug'])
    })

    it('should give --version no short flag when -V is taken', () => {
      const cmd = new Command('x').addOption('-V, --verbose').setVersion('1.0.0')
      expect(cmd.parseArgv(['-V']).opts).toEqual({ verbose: true })
      expect(cmd.parseArgv(['--version']).hooks.map((h) => h.name)).toEqual(['version'])
    })

    it('should still refuse two user options of the same name', () => {
      const cmd = new Command('x').addOption('-a, --all')
      expect(() => cmd.addOption('-b, --all')).toThrow('Option long name, --all already in use by: -a, --all')
      expect(() => cmd.addOption('-a, --any')).toThrow('Option short name, -a already in use by: -a, --all')
    })
  })

  describe('a hook for an option the command does not have', () => {
    it('should throw an error that names the option', () => {
      const cmd = new Command('x')
      expect(() => cmd.addOptionHook('nope' as never, () => {})).toThrow(
        'Cannot add a hook for option "nope": x has no such option'
      )
    })
  })

  describe('console.debug', () => {
    it('should not be replaced by constructing a command', () => {
      const before = console.debug
      new Command('x')
      expect(console.debug).toBe(before)
    })
  })

  describe('a negated option', () => {
    it('should report --no- on an option that takes a value', () => {
      const result = wowCool().parseArgv(['a', 'b', '-o', '1', '--no-optional-arg'])
      expect(result.errors).toEqual([
        'Option --optional-arg takes a value and cannot be negated: --no-optional-arg',
      ])
      expect(result.opts).toEqual({ optionalArg: '1' })
    })

    it('should set a boolean flag to false, by kebab-case and camelCase name', () => {
      const cmd = new Command('x').addOption('-u, --use-color', { defaultValue: true })
      expect(cmd.parseArgv(['--no-use-color']).opts).toEqual({ useColor: false })
      expect(cmd.parseArgv(['--no-useColor']).opts).toEqual({ useColor: false })
    })
  })

  describe('variadic options', () => {
    it('should collect the values of a variadic option given twice', () => {
      const cmd = new Command('x').addOption('-i, --include <globs...>')
      expect(cmd.parseArgv(['-i', 'a', 'b', '-i', 'c']).opts.include).toEqual(['a', 'b', 'c'])
      expect(cmd.parseArgv(['--include=a', '--include', 'b']).opts.include).toEqual(['a', 'b'])
    })

    it('should take positionals from the right place when one equals a value of the option', () => {
      const cmd = new Command('x').addArgument('<p>').addArgument('[q]').addOption('-i, --include <globs...>')
      const result = cmd.parseArgv(['a', 'b', '-i', 'x', 'a'])
      expect(result.args).toEqual(['a', 'b'])
      expect(result.opts.include).toEqual(['x', 'a'])
    })

    it('should stop at -- and leave what follows to the arguments', () => {
      const cmd = new Command('x').addArgument('[rest...]').addOption('-i, --include <globs...>')
      const result = cmd.parseArgv(['-i', 'a', '--', 'b', '-c'])
      expect(result.opts.include).toEqual(['a'])
      expect(result.args).toEqual([['b', '-c']])
    })

    it('should give an optional variadic option given with no value an empty array', () => {
      const cmd = new Command('x').addOption('-e, --exclude [globs...]', { defaultValue: ['node_modules'] })
      const result = cmd.parseArgv(['-e'])
      expect(result.errors).toBeUndefined()
      expect(result.opts.exclude).toEqual([])
    })

    it('should do the same when the option is given by its long name', () => {
      const cmd = new Command('x').addOption('-e, --exclude [globs...]', { defaultValue: ['node_modules'] })
      const result = cmd.parseArgv(['--exclude'])
      expect(result.errors).toBeUndefined()
      expect(result.opts.exclude).toEqual([])
    })
  })

  describe('words after --', () => {
    it('should not rename an option-like word after -- to its camelCase name', () => {
      const result = wowCool().parseArgv(['a', 'b', '-o', '1', '--', '--optional-arg', '--no-optional-arg'])
      expect(result.args).toEqual(['a', 'b', ['--optional-arg', '--no-optional-arg']])
    })

    it('should not take a word after -- for the name of a subcommand', () => {
      const root = new Command('x')
      const build = root.command('build')
      expect(root.parseArgv(['build']).cmd).toBe(build)
      expect(root.parseArgv(['--', 'build']).cmd).toBe(root)
    })
  })

  describe('unknown options', () => {
    it('should name an unknown short flag as it was given', () => {
      const result = new Command('x').parseArgv(['-z', '--zz'])
      expect(result.errors).toEqual(['Unknown option -z', 'Unknown option --zz'])
    })
  })

  describe('positionals that no argument takes', () => {
    it('should report arguments beyond the last one defined', () => {
      const result = new Command('x').addArgument('<f>').parseArgv(['a', 'b', 'c'])
      expect(result.errors).toEqual(['Unexpected argument `b`', 'Unexpected argument `c`'])
    })

    it('should report an unknown subcommand name', () => {
      const root = new Command('x')
      root.command('build')
      const result = root.parseArgv(['bild', 'x'])
      expect(result.cmd).toBe(root)
      expect(result.errors).toEqual(['Unknown command `bild`'])
    })

    it('should find a subcommand given after options of the parent', () => {
      const root = new Command('x').addOption('-v, --verbose').addOption('-n, --name <n>', { defaultValue: 'a' })
      const build = root.command('build').addArgument('[target]')
      const result = root.parseArgv(['-v', '-n', 'build', 'build', 't'])
      expect(result.cmd).toBe(build)
      expect(result.errors).toBeUndefined()
      expect(result.opts).toEqual({ verbose: true, name: 'build' })
      expect(result.args).toEqual(['t'])
    })

    it('should find a subcommand given after a value written right after a short flag of the parent', () => {
      const root = new Command('x').addOption('-v, --verbose').addOption('-n, --name <n>', { defaultValue: 'a' })
      const build = root.command('build').addArgument('[target]')
      // n takes a value and is not the last letter of the cluster: the rest of it is its value, not the next word
      const result = root.parseArgv(['-nv', 'build', 't'])
      expect(result.cmd).toBe(build)
      expect(result.errors).toBeUndefined()
      expect(result.opts).toEqual({ name: 'v' })
      expect(result.args).toEqual(['t'])
    })
  })
})
