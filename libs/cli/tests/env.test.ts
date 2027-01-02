import type { Option } from '../src/types/Option'
import assert from 'node:assert'
import { Command } from '../src/Command'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { env } from '../src/env'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getCommandOptions } from '../src/getCommandOptions'
import { it } from 'vitest'
import { recordSource } from './helpers/recordSource'
import { vi } from 'vitest'

// names of variables that no machine has
const PREFIX = 'ZZ_CLI_ENV'

const app = () => {
  return new Command('app')
    .use(env({ prefix: PREFIX }))
    .addOption('-D, --debug')
    .addOption('--out-dir [dir]', { defaultValue: 'dist' })
    .addOption('--init', { action: () => {} })
    .addOption('--last', { hideFromConfig: true })
    .addCommand('search', (search) => {
      return search
        .addOption('--ext [exts...]', { addsToDefault: true, defaultValue: ['.md'] })
        .addOption('--max-depth <n>', { type: 'number', required: false })
        .addOption('--depths <n...>', { type: 'number', required: false })
        .addOption('--token <v>', { choices: ['a', 'b'], required: false })
    })
}

const stub = (variables: Record<string, string>) => {
  for (const [name, value] of Object.entries(variables)) {
    vi.stubEnv(`${PREFIX}_${name}`, value)
  }
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe(env.name, () => {
  it('examples', () => {
    expect(() => {
      stub({ PORT: '80' })
      const cli = new Command('app').use(env({ prefix: PREFIX })).addOption('--port <n>', { type: 'number' })
      assert.strictEqual(cli.parseArgv([]).opts.port, 80, 'of the variable')
    }).not.toThrow()
  })

  it('should put itself on the root, typed', () => {
    const cli = app()
    expectTypeOf(cli.plugins.env.variableOf).toBeFunction()
    expect(cli.commands.search.valueSources).toEqual([])
    expect(cli.valueSources).toMatchObject([{ name: 'environment', hidesValue: true }])
  })

  describe('the variable of an option', () => {
    const variablesOf = (cli: ReturnType<typeof app>) => {
      const { search } = cli.commands
      return Object.fromEntries(
        getCommandOptions(search).map((option) => {
          return [option.long, cli.plugins.env.variableOf(option, search)]
        })
      )
    }

    it('should be named by the command that declared it, and none for a builtin, an action or a hidden one', () => {
      expect(variablesOf(app())).toEqual({
        'debug': 'ZZ_CLI_ENV_DEBUG',
        'out-dir': 'ZZ_CLI_ENV_OUT_DIR',
        'init': undefined,
        'last': undefined,
        'help': undefined,
        'ext': 'ZZ_CLI_ENV_SEARCH_EXT',
        'max-depth': 'ZZ_CLI_ENV_SEARCH_MAX_DEPTH',
        'depths': 'ZZ_CLI_ENV_SEARCH_DEPTHS',
        'token': 'ZZ_CLI_ENV_SEARCH_TOKEN',
      })
    })

    it('should be none for an option that the command does not have', () => {
      const cli = app()
      const option: Option = { type: 'boolean', flags: '--other', long: 'other', name: 'other' }
      expect(cli.plugins.env.variableOf(option, cli)).toBeUndefined()
    })
  })

  describe('a value', () => {
    it('should win over the default, and lose to what is typed', () => {
      stub({ OUT_DIR: 'from-env', DEBUG: 'true' })
      expect(app().parseArgv(['search']).opts).toMatchObject({ outDir: 'from-env', debug: true })
      expect(app().parseArgv(['search', '--out-dir', 'o', '--no-debug']).opts).toMatchObject({
        outDir: 'o',
        debug: false,
      })
    })

    it('should win over a source added after it, and lose to one added before it', () => {
      stub({ OUT_DIR: 'from-env' })
      const first = new Command('app')
        .addValueSource(recordSource('first', { outDir: 'a' }))
        .use(env({ prefix: PREFIX }))
        .addOption('--out-dir <dir>')
      expect(first.parseArgv([]).opts.outDir).toBe('a')
      const later = app().addValueSource(recordSource('later', { outDir: 'b' }))
      expect(later.parseArgv(['search']).opts).toMatchObject({ outDir: 'from-env' })
    })

    it('should add to a list that adds, also to what is typed', () => {
      stub({ SEARCH_EXT: ' .ts, .md,, ' })
      expect(app().parseArgv(['search']).opts).toMatchObject({ ext: ['.md', '.ts'] })
      expect(app().parseArgv(['search', '--ext', '.js']).opts).toMatchObject({ ext: ['.md', '.ts', '.js'] })
    })

    it('should be on for a flag for true, t, yes, y and 1 in any case, and off for anything else', () => {
      for (const value of ['true', 'T', 'Yes', 'y', '1']) {
        stub({ DEBUG: value })
        expect(app().parseArgv(['search']).opts, value).toMatchObject({ debug: true })
      }
      for (const value of ['no', '0', 'false', '', 'true ']) {
        stub({ DEBUG: value })
        expect(app().parseArgv(['search']).opts, value).toMatchObject({ debug: false })
      }
    })

    it('should make numbers, and a list of the parts between commas', () => {
      stub({ SEARCH_MAX_DEPTH: '80', SEARCH_DEPTHS: '1, 2,' })
      expect(app().parseArgv(['search']).opts).toMatchObject({ maxDepth: 80, depths: [1, 2] })
    })

    it('should be an error that names the option when it is no number or not among the choices', () => {
      stub({ SEARCH_MAX_DEPTH: '', SEARCH_DEPTHS: '1,y', SEARCH_TOKEN: 'c' })
      expect(app().parseArgv(['search']).errors).toEqual([
        'Invalid option value --max-depth <n> from environment: Got ``. Expected a number.',
        'Invalid option value --depths <n...> from environment: Got `y`. Expected a number.',
        'Invalid option value --token <v> from environment: Got `c`. Accepted values: [`a`,`b`]',
      ])
    })

    it('should be read when the command line is read', () => {
      const cli = app()
      expect(cli.parseArgv(['search']).opts).toMatchObject({ outDir: 'dist' })
      stub({ OUT_DIR: 'later' })
      expect(cli.parseArgv(['search']).opts).toMatchObject({ outDir: 'later' })
    })

    it('should not be read from what the environment inherits', () => {
      const inherited = `${PREFIX}_OUT_DIR`
      Object.defineProperty(Object.prototype, inherited, { value: 'inherited', configurable: true })
      try {
        expect(app().parseArgv(['search']).opts).toMatchObject({ outDir: 'dist' })
      } finally {
        Reflect.deleteProperty(Object.prototype, inherited)
      }
    })
  })

  describe('two options with one variable', () => {
    const message = 'The variable ZZ_CLI_ENV_SEARCH_EXT is of two options: app --search-ext and app search --ext.'

    it('should be an error when the command line is first read', () => {
      const cli = app().addOption('--search-ext <e>')
      expect(() => {
        return cli.parseArgv([])
      }).toThrow(message)
    })

    it('should be one also when a subcommand adds the option in its own beforeRead', () => {
      const cli = app().addOption('--search-depth <n>')
      cli.commands.search.beforeRead(() => {
        cli.commands.search.addOption('--depth <n>')
      })
      expect(() => {
        return cli.parseArgv([])
      }).toThrow('The variable ZZ_CLI_ENV_SEARCH_DEPTH is of two options')
    })

    it('should be one also when another plugin adds the command later', () => {
      const cli = new Command('app').use(env({ prefix: PREFIX })).addOption('--search-ext <e>')
      cli.beforeRead(() => {
        cli.addCommand('search', (search) => {
          return search.addOption('--ext <e>')
        })
      })
      expect(() => {
        return cli.renderHelp()
      }).toThrow(message)
    })

    it('should be one also when the option is added once the commands are complete', () => {
      const cli = new Command('app')
        .use(env({ prefix: PREFIX }))
        .addOption('--search-ext <e>')
        .addCommand('search', (search) => {
          return search.whenComplete(() => {
            search.addOption('--ext <e>')
          })
        })
      expect(() => {
        return cli.parseArgv([])
      }).toThrow(message)
    })

    it('should be none when one of them is hidden once the commands are complete', () => {
      const cli = app().addOption('--search-ext <e>', { required: false })
      const { search } = cli.commands
      search.whenComplete(() => {
        search.overrideOption('ext', { hideFromConfig: true })
      })
      expect(cli.parseArgv([]).errors).toBeUndefined()
    })
  })

  describe('the help', () => {
    const helpOf = (cmd: Command, helpWidth = 120) => {
      return cmd.setHelpSettings({ helpWidth }).renderHelp({ noColor: true })
    }
    const rule = (option: string, variable: string) => {
      return `\n\nAn option has an environment variable too: --${option} is ${variable}.\n`
    }

    it('should end with one line, an option of the command its example', () => {
      expect(
        helpOf(app().commands.search as unknown as Command).endsWith(rule('depths', 'ZZ_CLI_ENV_SEARCH_DEPTHS'))
      ).toBe(true)
    })

    it('should take an inherited option as the example when the command declares none', () => {
      const cli = app().addCommand('bare')
      expect(helpOf(cli.commands.bare as unknown as Command).endsWith(rule('debug', 'ZZ_CLI_ENV_DEBUG'))).toBe(
        true
      )
    })

    it('should end as it would without the plugin when no option listed has a variable', () => {
      const cli = new Command('app').use(env({ prefix: PREFIX }))
      expect(helpOf(cli as unknown as Command)).toBe(helpOf(new Command('app')))
    })

    it('should say that a default is from the environment, and never the value', () => {
      stub({ OUT_DIR: 'secret', SEARCH_EXT: '.secret' })
      const cli = app()
      const help = helpOf(cli.commands.search as unknown as Command)
      expect(help).toContain('(default: from environment)')
      expect(help).toContain('(default: from environment, adds to the default)')
      expect(help).not.toContain('secret')
    })
  })
})

describe(`${env.name} with an override`, () => {
  it('should give no variable to an option hidden from the config, on that command and below', () => {
    stub({ DEBUG: 'true' })
    const cli = app()
    const { search } = cli.commands
    search.overrideOption('debug', { hideFromConfig: true })
    const debugOn = (cmd: Parameters<typeof cli.plugins.env.variableOf>[1]) => {
      return cli.plugins.env.variableOf(
        cli.options.find(({ long }) => {
          return long === 'debug'
        })!,
        cmd
      )
    }
    expect(debugOn(cli)).toBe(`${PREFIX}_DEBUG`)
    expect(debugOn(search)).toBeUndefined()
    expect(cli.parseArgv(['search']).opts).not.toHaveProperty('debug')
  })

  it('should take no option hidden on the command as the example of its help, and take it where it is back', () => {
    const cli = new Command('app')
      .use(env({ prefix: PREFIX }))
      .addOption('--debug')
      .addCommand('off', (off) => {
        return off.overrideOption('debug', { hideFromConfig: true }).addCommand('on', (on) => {
          return on.overrideOption('debug', { hideFromConfig: false })
        })
      })
    const { off } = cli.commands
    const rule = `--debug is ${PREFIX}_DEBUG.`
    expect(cli.renderHelp({ noColor: true })).toContain(rule)
    expect(off.renderHelp({ noColor: true })).not.toContain('environment variable')
    expect(off.commands.on.renderHelp({ noColor: true })).toContain(rule)
    stub({ DEBUG: 'true' })
    expect(cli.parseArgv(['off']).opts).toEqual({})
    expect(cli.parseArgv(['off', 'on']).opts).toEqual({ debug: true })
  })
})
