import { CliConfig } from '../src/CliConfig'
import { Command } from '@bemoje/cli/Command'
import type { ConfigStore } from '@bemoje/config/ConfigStore'
import { Type } from '@sinclair/typebox'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'
import { vi } from 'vitest'

const testDir = getTempDataPath('cli-config-defaults')
let n = 0

type Settings = {
  /** what the config file holds before the app runs */
  kept?: object | string
  store?: (kept: ConfigStore<object>) => ConfigStore<object>
  upgrade?: (content: unknown, app: { cli: { name: string } }) => unknown
  check?: (config: object, app: { cli: { name: string } }) => string[]
}

/** An app with defaults and presets in a config file of its own. `run` gives what it logged, without colors. */
function create({ kept, store, upgrade, check }: Settings = {}) {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  if (kept !== undefined) {
    fs.outputFileSync(filepath, typeof kept === 'string' ? kept : JSON.stringify(kept))
  }
  const config = new CliConfig({
    filepath,
    settings: { maxResults: Type.Integer({ default: 0 }) },
    history: { dirpath: upath.join(dirpath, 'history') },
    defaults: true,
    presets: {},
    store,
    upgrade,
    check,
  })
  const logged: string[] = []
  const log = (line: unknown) => {
    return void logged.push(stripVTControlCharacters(String(line)))
  }
  const cli = new Command('app')
    .setVersion('1.2.3')
    .setLogger({ log, info: log, warn: log, error: log, debug: log })
    .addOption('-D, --debug')
    .addCommand('s | search', (cmd) => {
      return cmd
        .addArgument('[query]')
        .addOption('-e, --ext [exts...]', {
          description: 'Extensions.',
          normalizeValue: (ext) => {
            return ext.startsWith('.') ? ext : `.${ext}`
          },
        })
        .addOption('--dirs [dirs...]', {
          addsToDefault: true,
          defaultValue: ['src'],
          defaultValueDescription: 'the source',
        })
        .addOption('--open [launch]', { implicitValue: '' })
        .addOption('--clip <what>', { required: false, choices: ['paths', 'command'] })
        .addOption('--depth <n>', { required: false, type: 'number', choices: [1, 2] })
        .addOption('--sizes [sizes...]', { type: 'number' })
        .addOption('--color', { defaultValue: true })
        .addOption('--pipe')
        .addOption('--last', { hideFromConfig: true })
        .addOption('--wipe', { action: () => {} })
        .use(config.presets.addOn)
        .setAction((query, opts) => {
          return { query, ...opts }
        })
    })
    .addCommand('stats', (cmd) => {
      return cmd.setAction(() => {
        return config.file.load().maxResults
      })
    })
    .addCommand('shell', (cmd) => {
      return cmd.use(config.worksWithoutConfig).addCommand('print', (sub) => {
        return sub.setAction(() => {
          return 'printed'
        })
      })
    })
    .use(config.addOn)
    .use((cmd) => {
      cmd.commands.config.addCommand('where', (sub) => {
        return sub.setAction(() => {
          return 'here'
        })
      })
      return cmd
    })
    .setDefaultCommand('search')

  const run = async (...argv: string[]) => {
    logged.length = 0
    const result = await cli.parseArgv(argv).execute()
    return { result, output: logged.join('\n') }
  }
  return {
    config,
    cli,
    filepath,
    run,
    saved: () => {
      return fs.readJsonSync(filepath)
    },
    write: (content: object) => {
      fs.outputJsonSync(filepath, content)
    },
  }
}

const HELP = { noColor: true } as const

describe(CliConfig.name, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  describe('without defaults and upgrade', () => {
    const bare = () => {
      const filepath = upath.join(testDir, String(++n), 'config.json')
      const config = new CliConfig({
        filepath,
        settings: { name: Type.String({ default: 'x' }) },
        history: { dirpath: upath.join(testDir, String(n), 'history') },
      })
      const cli = new Command('app').use(config.addOn)
      return { filepath, config, cli }
    }

    it('should have the config file at once, and read nothing before it is asked for', () => {
      const { config, cli, filepath } = bare()
      cli.renderHelp()
      expect(fs.existsSync(filepath)).toBe(false)
      expect(config.file.load()).toEqual({ name: 'x' })
      expectTypeOf(config.file.load()).toEqualTypeOf<{ name: string }>()
    })

    it('should give the config command, and no presets, nor defaults to print', () => {
      const { config, cli } = bare()
      expect(Object.keys(cli.commands)).toEqual(['config'])
      expect(Object.keys(cli.commands.config.commands)).not.toContain('defaults')
      expect(config.presets).toBeUndefined()
    })
  })

  describe('without settings', () => {
    it('should have what the features add, and nothing else', async () => {
      const filepath = upath.join(testDir, String(++n), 'config.json')
      const config = new CliConfig({
        filepath,
        history: { dirpath: upath.join(testDir, String(n), 'history') },
        defaults: true,
        presets: {},
      })
      fs.outputJsonSync(filepath, { defaults: { app: { color: true } } })
      const cli = new Command('app').addOption('--color').use(config.addOn)
      cli.renderHelp()
      const loaded = config.file.load()
      expect(loaded).toEqual({ defaults: { app: { color: true } }, presets: {} })
      expectTypeOf<keyof typeof loaded>().toEqualTypeOf<'defaults' | 'presets'>()
      expect(cli.parseArgv([]).opts).toEqual({ color: true })
    })

    it('should be an empty config without features too', () => {
      const config = new CliConfig({
        filepath: upath.join(testDir, String(++n), 'config.json'),
        history: { dirpath: upath.join(testDir, String(n), 'history') },
      })
      expect(config.file.load()).toEqual({})
      expectTypeOf<keyof ReturnType<typeof config.file.load>>().toEqualTypeOf<never>()
    })
  })

  describe('file', () => {
    it('should be there only once the commands are complete', () => {
      const { config, cli } = create()
      expect(() => {
        return config.file
      }).toThrow('it is there once they are complete')
      cli.renderHelp()
      expect(config.file.load()).toMatchObject({ maxResults: 0, presets: {}, defaults: {} })
      expectTypeOf(config.file.load().maxResults).toEqualTypeOf<number>()
    })

    it('should give the commands and the config command, and those the app adds to it', async () => {
      const { cli, run } = create()
      expect(Object.keys(cli.commands)).toEqual(['search', 'stats', 'shell', 'presets', 'config'])
      expect(Object.keys(cli.commands.config.commands)).toContain('defaults')
      expect((await run('config', 'where')).result).toBe('here')
    })
  })

  describe('the schema', () => {
    it('should say the configurable options of each command, with the defaults of the app', () => {
      const { cli, filepath } = create()
      cli.renderHelp()
      const schema = fs.readJsonSync(filepath.replace(/json$/, 'schema.json'))
      const { defaults } = schema.properties
      expect(Object.keys(defaults.properties)).toEqual([
        'app',
        'app search',
        'app config restore',
        'app config reset',
      ])
      const search = defaults.properties['app search'].properties
      expect(Object.keys(search)).toEqual([
        'ext',
        'dirs',
        'open',
        'clip',
        'depth',
        'sizes',
        'color',
        'pipe',
        'presets',
      ])
      expect(search.ext).toMatchObject({ type: 'array', description: 'Extensions.', items: { type: 'string' } })
      expect(search.dirs.default).toEqual(['src'])
      expect(search.color).toMatchObject({ type: 'boolean', default: true })
      expect(search.depth.anyOf).toEqual([
        { const: 1, type: 'number' },
        { const: 2, type: 'number' },
      ])
      expect(search.sizes.items).toEqual({ type: 'number' })
    })

    it('should write no default of an option into the file, also when the config is changed or reset', () => {
      const { config, cli, saved } = create({ kept: { defaults: { 'app search': {} } } })
      cli.renderHelp()
      expect(saved().defaults).toEqual({ 'app search': {} })
      config.file.update((current) => {
        return { ...current, maxResults: 3 }
      })
      expect(saved().defaults).toEqual({ 'app search': {} })
      config.file.reset()
      expect(saved().defaults).toEqual({})
    })

    it.each([
      [{ 'app serch': {} }, 'defaults/app serch: Unexpected property'],
      [{ 'app search': { last: true } }, 'defaults/app search/last: Unexpected property'],
      [{ 'app search': { wipe: true } }, 'defaults/app search/wipe: Unexpected property'],
      [{ 'app search': { query: 'a' } }, 'defaults/app search/query: Unexpected property'],
      [{ 'app search': { pipe: 'yes' } }, 'defaults/app search/pipe'],
      [{ 'app stats': {} }, 'defaults/app stats: Unexpected property'],
    ])('should refuse %j, naming what is wrong', async (defaults, message) => {
      const { run } = create({ kept: { defaults } })
      await expect(run('stats')).rejects.toThrow(message)
    })
  })

  describe('the defaults', () => {
    const KEPT = {
      'app': { debug: true },
      'app search': {
        ext: ['ts', '.md'],
        dirs: ['docs'],
        open: 'code',
        clip: 'paths',
        depth: 2,
        sizes: [-1, 3],
        color: false,
        pipe: true,
      },
    }

    it('should be what the action gets, as the option keeps it, and the file as it is written', async () => {
      const { run, saved } = create({ kept: { defaults: KEPT } })
      expect((await run('search')).result).toMatchObject({
        debug: true,
        ext: ['.ts', '.md'],
        dirs: ['docs'],
        open: 'code',
        clip: 'paths',
        depth: 2,
        sizes: [-1, 3],
        color: false,
        pipe: true,
      })
      expect(saved().defaults).toEqual(KEPT)
    })

    it('should lose to the command line, and a list that adds has them first', async () => {
      const { run } = create({ kept: { defaults: KEPT } })
      const { result } = await run('search', '--clip', 'command', '--color', '--dirs', 'lib')
      expect(result).toMatchObject({ clip: 'command', color: true, dirs: ['docs', 'lib'] })
    })

    it('should take a number as JSON has it, also one that is no word of the command line', async () => {
      const { run } = create({ kept: { defaults: { 'app search': { sizes: [1e-7, 1e21] } } } })
      expect((await run('search')).result).toMatchObject({ sizes: [1e-7, 1e21] })
    })

    it('should be shown by the help as the defaults', () => {
      const { cli } = create({ kept: { defaults: KEPT } })
      const help = cli.renderHelp(HELP).replaceAll(/\s+/g, ' ')
      expect(help).toMatch(/--ext \[exts\.\.\.\] Extensions\. \(default: [^)]*\.ts/)
      expect(create().cli.renderHelp(HELP)).toContain('default: the source')
      expect(help).toContain('default: [docs]')
    })

    it.each([
      [{ clip: 'both' }, 'clip'],
      [{ depth: 3 }, 'depth'],
    ])('should refuse %j, which is none of the choices', async (values, name) => {
      const { run } = create({ kept: { defaults: { 'app search': values } } })
      await expect(run('search')).rejects.toThrow(`defaults/app search/${name}`)
    })

    it('should refuse what normalizing a value throws, on load, update and restore', async () => {
      const filepath = upath.join(testDir, String(++n), 'config.json')
      const config = new CliConfig({
        filepath,
        history: { dirpath: upath.join(testDir, String(n), 'history') },
        defaults: true,
      })
      const cli = new Command('app')
        .addOption('--name <name>', {
          required: false,
          choices: ['A'],
          normalizeValue: (name) => {
            if (name === 'no') {
              throw new Error('Not that.')
            }
            return name.toUpperCase()
          },
        })
        .use(config.addOn)
      cli.renderHelp()
      const message =
        'Invalid config.\n  defaults/app/name: Invalid option value --name <name>: Got `no`. Not that.'
      expect(() => {
        return config.file.restore('{"defaults":{"app":{"name":"no"}}}')
      }).toThrow(message)
      expect(() => {
        return config.file.update((current) => {
          return { ...current, defaults: { app: { name: 'b' } } }
        })
      }).toThrow('Accepted values: [`A`]')
      expect(config.file.load().defaults).toEqual({})
      expect(config.file.restore('{"defaults":{"app":{"name":"a"}}}').defaults).toEqual({ app: { name: 'a' } })
    })

    it('should answer a confirmation in advance, also of the config commands', async () => {
      const { run, saved } = create({ kept: { maxResults: 4, defaults: { 'app config reset': { yes: true } } } })
      await run('config', 'reset')
      expect(saved()).toMatchObject({ maxResults: 0, defaults: {} })
    })

    it('should not take an option whose name every object has', async () => {
      const config = new CliConfig({
        filepath: upath.join(testDir, String(++n), 'config.json'),
        history: { dirpath: upath.join(testDir, String(n), 'history') },
        defaults: true,
      })
      const cli = new Command('app').addOption('--to-string').addOption('--pipe').use(config.addOn)
      cli.renderHelp()
      const load = () => {
        return config.file.restore('{"defaults":{"app":{"pipe":true}}}').defaults
      }
      expect(load()).toEqual({ app: { pipe: true } })
    })

    it('should name the presets that a run starts from', async () => {
      const { run } = create({
        kept: { presets: { md: '-e md' }, defaults: { 'app search': { presets: ['md'] } } },
      })
      expect((await run('search')).result).toMatchObject({ presets: ['md'], ext: ['.md'] })
    })
  })

  describe('config defaults', () => {
    it('should print the default that holds now of every configurable option', async () => {
      const { run } = create({ kept: { defaults: { 'app search': { clip: 'paths', ext: ['ts'] } } } })
      expect(JSON.parse((await run('config', 'defaults')).output)).toEqual({
        'app': { debug: false },
        'app config restore': { yes: false },
        'app config reset': { yes: false },
        'app search': {
          ext: ['.ts'],
          dirs: ['src'],
          clip: 'paths',
          sizes: [],
          color: true,
          pipe: false,
          presets: [],
        },
      })
    })

    it('should print what the config takes', async () => {
      const { run, write, cli } = create()
      const { output } = await run('config', 'defaults')
      write({ defaults: JSON.parse(output) })
      expect(cli.parseArgv(['search']).errors).toBeUndefined()
      expect((await run('stats')).result).toBe(0)
    })
  })

  describe('a config that is not valid', () => {
    it.each([
      ['is not as the schema says', { defaults: { 'app serch': {} } }, 'Invalid config.'],
      ['is no JSON', '{', 'is no JSON'],
    ])('should leave the help, the version and the config commands when it %s', async (_what, kept, message) => {
      const { cli, run, filepath } = create({ kept })
      expect(cli.renderHelp(HELP)).toContain('search')
      expect((await run('--version')).output).toBe('1.2.3')
      expect((await run('search', '--help')).output).toContain('--clip')
      expect((await run('config', 'path')).output).toBe(filepath)
      expect((await run('config', 'where')).result).toBe('here')
      expect(JSON.parse((await run('config', 'defaults')).output)['app search'].dirs).toEqual(['src'])
      await expect(run('stats')).rejects.toThrow(message)
      await expect(run('search')).rejects.toThrow(message)
      await expect(run('presets')).rejects.toThrow(message)
    })

    it('should leave a command that works without it, and those below it', async () => {
      const { run } = create({ kept: '{' })
      expect((await run('shell', 'print')).result).toBe('printed')
      expect((await run('shell')).output).toContain('print')
    })

    it('should be mended by config reset', async () => {
      const { run, saved } = create({ kept: '{' })
      await run('config', 'reset', '-y')
      expect(saved().defaults).toEqual({})
    })
  })

  describe('store, upgrade and check', () => {
    it('should keep the file by what wraps it', () => {
      const parse = vi.fn()
      const { cli, saved } = create({
        kept: { maxResults: 1 },
        store: (kept) => {
          return {
            read: () => {
              return kept.read()
            },
            parse: (text) => {
              parse()
              return kept.parse(text)
            },
            write: (content) => {
              return kept.write(content)
            },
          }
        },
      })
      cli.renderHelp()
      expect(parse).toHaveBeenCalled()
      expect(saved().maxResults).toBe(1)
    })

    it('should save what upgrade makes of a config of before, with the app in its hands', () => {
      const { cli, saved } = create({
        kept: { limit: 4 },
        upgrade: (content, app) => {
          const { limit, ...rest } = content as { limit?: number }
          return limit === undefined ? content : { ...rest, maxResults: limit, presets: { [app.cli.name]: '' } }
        },
      })
      cli.renderHelp()
      expect(saved()).toMatchObject({ maxResults: 4, presets: { app: '' } })
      expect(saved()).not.toHaveProperty('limit')
    })

    it('should take an error of upgrade that is of the config for one', async () => {
      const { run } = create({
        kept: {},
        upgrade: () => {
          throw new Error('Not that shape.', { cause: new SyntaxError() })
        },
      })
      expect((await run('config', 'path')).output).toContain('config.json')
      await expect(run('stats')).rejects.toThrow('Not that shape.')
    })

    it('should refuse a config that check finds something wrong with, also to write it', async () => {
      const check = vi.fn((config: object, { cli }: { cli: { name: string } }) => {
        return 'maxResults' in config && config.maxResults === 7 ? [`maxResults: not 7 in ${cli.name}`] : []
      })
      const { run, config, saved } = create({ kept: { maxResults: 7 }, check })
      await expect(run('stats')).rejects.toThrow('Invalid config.\n  maxResults: not 7 in app')
      expect((await run('config', 'path')).output).toContain('config.json')
      expect(saved()).toEqual({ maxResults: 7 })
      config.file.reset()
      expect(() => {
        return config.file.update((current) => {
          return { ...current, maxResults: 7 }
        })
      }).toThrow('not 7')
      expect(saved().maxResults).toBe(0)
    })

    it('should let a bug through', () => {
      const { cli } = create({
        kept: {},
        upgrade: () => {
          throw new TypeError('a bug')
        },
      })
      expect(() => {
        return cli.renderHelp()
      }).toThrow('a bug')
    })
  })
})
