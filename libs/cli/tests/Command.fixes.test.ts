import { Command } from '../src/Command'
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

    it('should give an optional [value] option its implicitValue instead', () => {
      const cmd = () => {
        return new Command('x').addOption('-c, --cwd [dir]', { implicitValue: '.' }).addOption('-f, --force')
      }
      expect(cmd().parseArgv(['--cwd']).opts).toEqual({ cwd: '.' })
      expect(cmd().parseArgv(['--cwd', '-f']).opts).toEqual({ cwd: '.', force: true })
      expect(cmd().parseArgv(['-c']).opts).toEqual({ cwd: '.' })
      expect(cmd().parseArgv(['-fc']).opts).toEqual({ cwd: '.', force: true })
      expect(cmd().parseArgv(['-c', 'src', '-f']).opts).toEqual({ cwd: 'src', force: true })
      expect(cmd().parseArgv(['--cwd=src']).opts).toEqual({ cwd: 'src' })
      expect(cmd().parseArgv(['-f']).opts).toEqual({ force: true })
      expect(cmd().parseArgv(['-fc']).errors).toBeUndefined()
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

  describe('a <value> option with required: false', () => {
    const command = () => {
      return new Command('x')
        .addOption('-f, --file <path>', { required: false })
        .addOption('-i, --include <globs...>', { required: false })
    }

    it('should not be an error when it is not given', () => {
      expect(command().parseArgv([]).errors).toBeUndefined()
      expect(command().parseArgv([]).opts).toEqual({})
    })

    it('should still need a value when it is given', () => {
      expect(command().parseArgv(['-f']).errors).toEqual(['Option --file requires a value'])
      expect(command().parseArgv(['-i']).errors).toEqual(['Option --include requires a value'])
      expect(command().parseArgv(['-f', 'a', '-i', 'b', 'c']).opts).toEqual({ file: 'a', include: ['b', 'c'] })
    })

    it('should be shown in the help as it is written', () => {
      expect(command().renderHelp({ noColor: true })).toContain('-f, --file <path>')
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
      expect(result.optionAction?.name).toBe('help')
      await result.execute()
      expect(process.exitCode).toBeUndefined()
    })
  })

  describe('a built-in option replaced by an option of the same long name', () => {
    it('should let --help and --version be replaced too', () => {
      const cmd = new Command('x').setVersion('1.0.0').addOption('-v, --version <v>').addOption('-H, --help')
      const result = cmd.parseArgv(['--version', '2', '--help'])
      expect(result.errors).toBeUndefined()
      expect(result.optionAction).toBeUndefined()
      expect(result.opts).toEqual({ version: '2', help: true })
    })

    it('should let a user option take a built-in short flag; the built-in keeps its long name', () => {
      const cmd = new Command('x').addOption('-h, --host <addr>', { defaultValue: 'localhost' })
      const help = cmd.options.find((o) => {
        return o.long === 'help'
      })!
      expect(help.short).toBeUndefined()
      expect(help.flags).toBe('--help')
      expect(cmd.parseArgv(['-h', 'example.org']).opts).toEqual({ host: 'example.org' })
      expect(cmd.parseArgv(['--help']).optionAction?.name).toBe('help')
      expect(cmd.renderHelp({ noColor: true })).toContain('--help')
    })

    it('should not change the built-in of the parent when a subcommand replaces it', () => {
      const root = new Command('x')
      root.addCommand('sub').commands.sub.addOption('-H, --help')
      expect(
        root.options.find((o) => {
          return o.long === 'help'
        })?.short
      ).toBe('h')
      expect(root.parseArgv(['-h']).optionAction?.name).toBe('help')
    })

    it('should give --version no short flag when -V is taken', () => {
      const cmd = new Command('x').addOption('-V, --verbose').setVersion('1.0.0')
      expect(cmd.parseArgv(['-V']).opts).toEqual({ verbose: true })
      expect(cmd.parseArgv(['--version']).optionAction?.name).toBe('version')
    })

    it('should give --version the short flag asked for, the last one when it is set again', () => {
      const cmd = new Command('x').setVersion('1.0.0', { short: 'v' })
      expect(cmd.parseArgv(['-v']).optionAction?.name).toBe('version')
      cmd.setVersion('2.0.0')
      expect(cmd.parseArgv(['-V']).optionAction?.name).toBe('version')
      expect(cmd.parseArgv(['-v']).errors).toBeDefined()
      expect(
        cmd.options.filter((o) => {
          return o.name === 'version'
        })
      ).toHaveLength(1)
    })

    it('should still refuse two user options of the same name', () => {
      const cmd = new Command('x').addOption('-a, --all')
      expect(() => {
        return cmd.addOption('-b, --all')
      }).toThrow('Option long name, --all already in use by: -a, --all')
      expect(() => {
        return cmd.addOption('-a, --any')
      }).toThrow('Option short name, -a already in use by: -a, --all')
    })
  })

  describe('a negated option', () => {
    const negatable = () => {
      return new Command('x')
        .addOption('-i, --use-prompt', { negate: true })
        .addOption('-v, --verbose')
        .addOption('-c, --cwd [dir]')
    }

    const opts = (...words: string[]) => {
      return negatable().parseArgv(words).opts
    }

    it('should turn it on by its short flag, and off by the uppercase one or --no-', () => {
      expect(opts('-i')).toEqual({ usePrompt: true })
      expect(opts('-I')).toEqual({ usePrompt: false })
      expect(opts('--use-prompt')).toEqual({ usePrompt: true })
      expect(opts('--no-use-prompt')).toEqual({ usePrompt: false })
      expect(opts()).toEqual({})
    })

    it('should read both letters among flags given together, and before a value in the same word', () => {
      expect(opts('-vI')).toEqual({ verbose: true, usePrompt: false })
      expect(opts('-Iv')).toEqual({ verbose: true, usePrompt: false })
      expect(opts('-iv')).toEqual({ verbose: true, usePrompt: true })
      expect(opts('-Icsrc')).toEqual({ usePrompt: false, cwd: 'src' })
      expect(opts('-icsrc')).toEqual({ usePrompt: true, cwd: 'src' })
    })

    it('should let the later one win', () => {
      expect(opts('-I', '-i')).toEqual({ usePrompt: true })
      expect(opts('-i', '-I')).toEqual({ usePrompt: false })
      expect(opts('-iI')).toEqual({ usePrompt: false })
      expect(opts('-Ii')).toEqual({ usePrompt: true })
      expect(opts('-I', '--use-prompt')).toEqual({ usePrompt: true })
      expect(opts('--no-use-prompt', '-i')).toEqual({ usePrompt: true })
    })

    it('should be the same for a flag given twice', () => {
      expect(opts('-II')).toEqual({ usePrompt: false })
      expect(opts('-i', '-i')).toEqual({ usePrompt: true })
    })

    it('should not read the value of an option, nor a word after --, as the flag', () => {
      expect(opts('-cI')).toEqual({ cwd: 'I' })
      expect(opts('--cwd=-I')).toEqual({ cwd: '-I' })
      expect(negatable().addArgument('[words...]').parseArgv(['--', '-I']).args).toEqual([['-I']])
    })

    it('should refuse a value given to the uppercase flag', () => {
      expect(negatable().parseArgv(['-I=x']).errors).toEqual([
        'Option --use-prompt does not take a value: --use-prompt=x',
      ])
    })

    it('should take the uppercase flag for one it knows', () => {
      const cmd = negatable().setUnknownOptionsAsArguments().addArgument('[words...]')
      expect(cmd.parseArgv(['-I', '-v']).opts).toEqual({ usePrompt: false, verbose: true })
    })

    it('should be turned off by --no- alone with an uppercase short flag or none', () => {
      const cmd = new Command('x')
        .addOption('-A, --absolute', { negate: true })
        .addOption('--color', { negate: true })
        .addOption('-a, --all')
      expect(cmd.parseArgv(['-A', '--color']).opts).toEqual({ absolute: true, color: true })
      expect(cmd.parseArgv(['-A', '--no-absolute', '--no-color']).opts).toEqual({ absolute: false, color: false })
      expect(cmd.parseArgv(['-a']).opts).toEqual({ all: true })
      const help = cmd.renderHelp({ noColor: true })
      expect(help).toContain('-A, --[no-]absolute')
      expect(help).toContain('--[no-]color')
    })

    it('should leave a letter free without negate', () => {
      const cmd = new Command('x').addOption('-i, --interactive').addOption('-I, --include')
      expect(cmd.parseArgv(['-I']).opts).toEqual({ include: true })
    })

    it('should be shown in the help with both letters', () => {
      expect(negatable().renderHelp({ noColor: true })).toContain('-i, -I, --[no-]use-prompt')
    })

    describe('a letter that two options want', () => {
      const BOTH = 'both use -I: the uppercase of the short flag of a negatable option turns it off'

      it('should be refused for a negatable option whose uppercase is taken', () => {
        const cmd = new Command('x').addOption('-I, --include')
        expect(() => {
          return cmd.addOption('-i, --interactive', { negate: true })
        }).toThrow(`Options -I, --include and -i, --interactive ${BOTH}`)
      })

      it('should be refused for a later option that wants the uppercase', () => {
        expect(() => {
          return negatable().addOption('-I, --include')
        }).toThrow(`Options -i, --use-prompt and -I, --include ${BOTH}`)
      })

      it('should be refused between a command and the one below it, whichever is added first', () => {
        expect(() => {
          return negatable().addCommand('sub', (sub) => {
            return sub.addOption('-I, --include')
          })
        }).toThrow(BOTH)
        const cmd = new Command('x').addCommand('sub', (sub) => {
          return sub.addOption('-I, --include')
        })
        expect(() => {
          return cmd.addOption('-i, --interactive', { negate: true })
        }).toThrow(BOTH)
      })

      it('should be refused for a command made elsewhere', () => {
        const made = new Command('sub').addOption('-I, --include')
        expect(() => {
          return negatable().addCommand('sub', made)
        }).toThrow('its option -I, --include has the long name or the short flag of -i, --use-prompt')
      })

      it('should be taken from --version, whichever is added first', () => {
        const negatedFirst = new Command('x').addOption('-v, --verbose', { negate: true }).setVersion('1.0.0')
        const versionFirst = new Command('x').setVersion('1.0.0').addOption('-v, --verbose', { negate: true })
        for (const cmd of [negatedFirst, versionFirst]) {
          expect(cmd.parseArgv(['-V']).opts).toEqual({ verbose: false })
          expect(cmd.renderHelp({ noColor: true })).not.toContain('-V, --version')
        }
      })

      it('should be taken from a --version of the command above', () => {
        const cmd = new Command('x').setVersion('1.0.0').addCommand('sub', (sub) => {
          return sub.addOption('-v, --verbose', { negate: true })
        })
        expect(cmd.commands.sub.parseArgv(['-V']).opts).toEqual({ verbose: false })
      })
    })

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

    it('should do the same when an option, also one that is not known, or -- comes after it', () => {
      const cmd = new Command('x')
        .addArgument('[rest...]')
        .addOption('-e, --exclude [globs...]', { defaultValue: ['node_modules'] })
        .addOption('-f, --force')
      for (const argv of [
        ['-e', '-f'],
        ['--exclude', '--force'],
        ['-fe', '-f'],
        ['-e', '-f', '-e'],
      ]) {
        const result = cmd.parseArgv(argv)
        expect(result.errors, argv.join(' ')).toBeUndefined()
        expect(result.opts, argv.join(' ')).toEqual({ exclude: [], force: true })
      }
      const ended = cmd.parseArgv(['-e', '--', 'a'])
      expect(ended.errors).toBeUndefined()
      expect(ended.opts.exclude).toEqual([])
      expect(ended.args).toEqual([['a']])
      const unknown = cmd.parseArgv(['-e', '--nosuch'])
      expect(unknown.errors).toEqual([expect.stringContaining('--nosuch')])
      expect(unknown.opts.exclude).toEqual([])
    })
  })

  describe('words after --', () => {
    it('should not rename an option-like word after -- to its camelCase name', () => {
      const result = wowCool().parseArgv(['a', 'b', '-o', '1', '--', '--optional-arg', '--no-optional-arg'])
      expect(result.args).toEqual(['a', 'b', ['--optional-arg', '--no-optional-arg']])
    })

    it('should not take a word after -- for the name of a subcommand', () => {
      const root = new Command('x')
      const build = root.addCommand('build').commands.build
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
      root.addCommand('build')
      const result = root.parseArgv(['bild', 'x'])
      expect(result.cmd).toBe(root)
      expect(result.errors).toEqual(['Unknown command `bild`'])
    })

    it('should find a subcommand given after options of the parent', () => {
      const root = new Command('x').addOption('-v, --verbose').addOption('-n, --name <n>', { defaultValue: 'a' })
      const build = root.addCommand('build').commands.build.addArgument('[target]')
      const result = root.parseArgv(['-v', '-n', 'build', 'build', 't'])
      expect(result.cmd).toBe(build)
      expect(result.errors).toBeUndefined()
      expect(result.opts).toEqual({ verbose: true, name: 'build' })
      expect(result.args).toEqual(['t'])
    })

    it('should find a subcommand given after a value written right after a short flag of the parent', () => {
      const root = new Command('x').addOption('-v, --verbose').addOption('-n, --name <n>', { defaultValue: 'a' })
      const build = root.addCommand('build').commands.build.addArgument('[target]')
      // n takes a value and is not the last letter of the cluster: the rest of it is its value, not the next word
      const result = root.parseArgv(['-nv', 'build', 't'])
      expect(result.cmd).toBe(build)
      expect(result.errors).toBeUndefined()
      expect(result.opts).toEqual({ name: 'v' })
      expect(result.args).toEqual(['t'])
    })
  })

  describe('the parameters of an action', () => {
    it('should be one for each argument, then the options and the context, also for those left out', async () => {
      const action = vi.fn()
      const cmd = new Command('x').addArgument('[name]').addArgument('[out]').setAction(action)

      await cmd.parseArgv([]).execute()
      await cmd.parseArgv(['a']).execute()

      expect(action.mock.calls).toStrictEqual([
        [undefined, undefined, {}, expect.objectContaining({ args: [undefined, undefined] })],
        ['a', undefined, {}, expect.objectContaining({ args: ['a', undefined] })],
      ])
    })

    it('should be no values for a variadic argument that nothing is given to', () => {
      const cmd = new Command('x').addArgument('[name]').addArgument('[files...]')
      expect(cmd.parseArgv([]).args).toStrictEqual([undefined, []])
    })

    it('should give the options in their place after an argument that is left out', async () => {
      const cmd = new Command('x')
        .addArgument('[name]')
        .addOption('-f, --force')
        .setAction((name, opts) => {
          expectTypeOf(name).toEqualTypeOf<string | undefined>()
          return { name, force: opts.force }
        })

      expect(await cmd.parseArgv(['--force']).execute()).toStrictEqual({ name: undefined, force: true })
    })
  })

  describe('a word that names a property of every object', () => {
    const words = ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf']
    const app = () => {
      return new Command('app').addCommand('open', (cmd) => {
        return cmd.addArgument('[file]')
      })
    }

    it.each(words)('should be an unknown command, and an argument like any other: %s', (word) => {
      expect(app().parseArgv([word]).errors).toEqual([`Unknown command \`${word}\``])
      expect(app().parseArgv(['open', word]).args).toStrictEqual([word])
    })

    it.each(words)('should be an unknown option like any other: --%s', (word) => {
      const cmd = new Command('x')
      expect(cmd.parseArgv([`--${word}`]).errors).toEqual([`Unknown option --${word}`])
      expect(cmd.parseArgv([`--${word}=1`]).errors).toEqual([`Unknown option --${word}`])
    })

    it('should take --__proto__ after -- as an argument, and hand it on where unknown options are', () => {
      const cmd = new Command('x').addArgument('[words...]')
      expect(cmd.parseArgv(['--', '--__proto__']).args).toStrictEqual([['--__proto__']])
      expect(cmd.setUnknownOptionsAsArguments().parseArgv(['--__proto__']).args).toStrictEqual([['--__proto__']])
    })

    it('should report a required option of such a name that is missing', () => {
      const cmd = new Command('x').addOption('--constructor <v>').addOption('--to-string <v...>')
      expect(cmd.parseArgv([]).errors).toEqual([
        'Missing option --constructor <v>',
        'Missing option --to-string <v...>',
      ])
    })

    it('should give an option of such a name that is not given no value', () => {
      const result = new Command('x').addOption('--constructor [v]').addOption('--value-of').parseArgv([])
      expect(result.opts.constructor).toBeUndefined()
      expect(result.opts.valueOf).toBeUndefined()
    })

    it('should give an option of such a name its values', () => {
      const cmd = new Command('x').addOption('--constructor <v>').addOption('--to-string <v...>')
      const result = cmd.parseArgv(['--constructor', 'a', '--to-string', 'b', 'c'])
      expect(result.errors).toBeUndefined()
      expect(result.opts).toStrictEqual({ constructor: 'a', toString: ['b', 'c'] })
    })

    it('should not read an environment variable of such a name that is not set', () => {
      const cmd = new Command('x').addOption('--tags <v...>', { env: 'constructor' })
      expect(cmd.parseArgv(['--tags', 'a']).opts).toEqual({ tags: ['a'] })
      expect(cmd.parseArgv([]).errors).toEqual(['Missing option --tags <v...>'])
    })

    it('should be the name of a subcommand like any other', () => {
      const root = new Command('x').addCommand('__proto__').addCommand('constructor')
      expect(root.parseArgv(['__proto__']).name).toBe('__proto__')
      expect(root.parseArgv(['constructor']).name).toBe('constructor')
      expect(root.renderHelp({ noColor: true })).toContain('__proto__')
    })
  })
})
