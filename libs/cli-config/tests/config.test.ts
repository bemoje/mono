import { Command } from '@bemoje/cli/Command'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigStore } from '@bemoje/config/ConfigStore'
import { afterAll } from 'vitest'
import { config } from '../src/config'
import { configFileOf } from '../src/internal/configFileOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { presets } from '../src/presets'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'
import { vi } from 'vitest'
import { worksWithoutConfig } from '../src/worksWithoutConfig'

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
        .use(presets())
        .setAction((query, opts) => {
          return { query, ...opts }
        })
    })
    .addCommand('stats', (cmd) => {
      return cmd.setAction(() => {
        return 'counted'
      })
    })
    .addCommand('shell', (cmd) => {
      return cmd.use(worksWithoutConfig).addCommand('print', (sub) => {
        return sub.setAction(() => {
          return 'printed'
        })
      })
    })
    .use(
      config({
        filepath,
        history: { dirpath: upath.join(dirpath, 'history') },
        defaults: true,
        store,
        upgrade,
        check,
      })
    )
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
    file: () => {
      return configFileOf(cli)
    },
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

describe(config.name, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  /** An app of nothing but what is given, with a config file of its own. */
  const bare = (kept?: object, { defaults }: { defaults?: boolean } = {}) => {
    const filepath = upath.join(testDir, String(++n), 'config.json')
    if (kept !== undefined) {
      fs.outputJsonSync(filepath, kept)
    }
    const history = { dirpath: upath.join(testDir, String(n), 'history') }
    const cli = new Command('app').addOption('--color').use(config({ filepath, history, defaults }))
    return { filepath, cli }
  }

  describe('without defaults and presets', () => {
    it('should load the config before the first word, and give the config command alone', () => {
      const { cli, filepath } = bare({})
      const schemaFilepath = filepath.replace(/json$/, 'schema.json')
      expect(fs.existsSync(schemaFilepath)).toBe(false)
      cli.renderHelp()
      expect(fs.existsSync(schemaFilepath)).toBe(true)
      expect(configFileOf(cli).load()).toEqual({})
      expect(Object.keys(cli.commands)).toEqual(['config'])
      expect(Object.keys(cli.commands.config.commands)).not.toContain('defaults')
    })
  })

  describe('with defaults', () => {
    it('should keep them in the config, and nothing else', () => {
      const { cli } = bare({ defaults: { app: { color: true } } }, { defaults: true })
      expect(cli.parseArgv([]).opts).toEqual({ color: true })
      expect(configFileOf(cli).load()).toEqual({ defaults: { app: { color: true } } })
    })
  })

  describe('without a config file', () => {
    it('should run as with an empty one, and write nothing', async () => {
      const { cli, run, filepath } = create()
      cli.renderHelp()
      expect((await run('search')).result).toMatchObject({ dirs: ['src'], color: true })
      for (const argv of [
        ['--version'],
        ['presets'],
        ['config', 'path'],
        ['config', 'history'],
        ['config', 'defaults'],
      ]) {
        await run(...argv)
      }
      expect(fs.existsSync(upath.dirname(filepath))).toBe(false)
    })

    it('should make it once something is saved, with the schema beside it and one copy', async () => {
      const { run, saved, filepath } = create()
      await run('presets', 'set', 'md', '-e', 'md')
      expect(saved()).toEqual({ $schema: './config.schema.json', presets: { md: '--ext .md' }, defaults: {} })
      expect(fs.existsSync(filepath.replace(/json$/, 'schema.json'))).toBe(true)
      expect(fs.readdirSync(upath.join(upath.dirname(filepath), 'history'))).toHaveLength(1)
    })
  })

  describe('two trees of commands', () => {
    it('should each have its own state of plugins that both take', () => {
      const filepath = upath.join(testDir, String(++n), 'config.json')
      const history = { dirpath: upath.join(testDir, String(n), 'history') }
      const [configPlugin, presetsPlugin] = [config({ filepath, history, defaults: true }), presets()]
      const readTree = (kept: object) => {
        fs.outputJsonSync(filepath, kept)
        const cli = new Command('app')
          .addCommand('run', (cmd) => {
            return cmd.addOption('--depth <n>', { type: 'number', defaultValue: 1 }).use(presetsPlugin)
          })
          .use(configPlugin)
        cli.renderHelp()
        return cli
      }
      const one = readTree({ defaults: { 'app run': { depth: 7 } } })
      const two = readTree({ presets: { deep: '--depth 9' } })
      expect(one.parseArgv(['run']).opts).toMatchObject({ depth: 7 })
      expect(two.parseArgv(['run']).opts).toMatchObject({ depth: 1 })
      expect(two.parseArgv(['run', '-p', 'deep']).opts).toMatchObject({ depth: 9 })
    })

    it('should each have its own config, defaults and failure', async () => {
      const one = bare({ defaults: { app: { color: true } } }, { defaults: true })
      const two = bare({ defaults: 1 }, { defaults: true })
      expect(one.cli.parseArgv([]).opts).toEqual({ color: true })
      expect(two.cli.parseArgv([]).opts).toEqual({})
      expect(configFileOf(one.cli)).not.toBe(configFileOf(two.cli))
      await expect(two.cli.parseArgv([]).execute()).rejects.toThrow('Invalid config.')
      await expect(one.cli.setLogger(console).parseArgv(['config', 'path']).execute()).resolves.toBeUndefined()
    })
  })

  describe('the config of a CLI with presets', () => {
    it('should give the commands and the config command, and those the app adds to it', async () => {
      const { cli, run } = create()
      cli.renderHelp()
      expect(Object.keys(cli.commands)).toEqual(['search', 'stats', 'shell', 'config', 'presets'])
      expect(Object.keys(cli.commands.config.commands)).toContain('defaults')
      expect((await run('config', 'where')).result).toBe('here')
    })
  })

  describe('an option that the help leaves out', () => {
    it('should be configurable as any other, and be held by a preset', async () => {
      const filepath = upath.join(testDir, String(++n), 'config.json')
      fs.outputJsonSync(filepath, {
        presets: { deep: '--depth 5' },
        defaults: { 'app search': { depth: 3 } },
      })
      const logged: string[] = []
      const log = (line: unknown) => {
        return void logged.push(String(line))
      }
      const cli = new Command('app')
        .setLogger({ log, info: log, warn: log, error: log, debug: log })
        .addCommand('search', (cmd) => {
          return cmd
            .addOption('--depth <n>', { type: 'number', defaultValue: 1, hideFromHelp: true })
            .use(presets())
        })
        .use(config({ filepath, history: { dirpath: upath.join(testDir, String(n), 'history') }, defaults: true }))
      expect(cli.commands.search.renderHelp(HELP)).not.toContain('--depth')
      expect(cli.parseArgv(['search']).opts).toMatchObject({ depth: 3 })
      expect(cli.parseArgv(['search', '-p', 'deep']).opts).toMatchObject({ depth: 5 })
      const schema = fs.readJsonSync(filepath.replace(/json$/, 'schema.json'))
      expect(schema.properties.defaults.properties['app search'].properties.depth).toMatchObject({ default: 1 })
      await cli.parseArgv(['config', 'defaults']).execute()
      expect(JSON.parse(logged.at(-1)!)['app search']).toMatchObject({ depth: 3 })
    })
  })

  describe('the schema', () => {
    it('should say of the file the presets and the defaults, and nothing else', () => {
      const { cli, filepath } = create({ kept: {} })
      cli.renderHelp()
      const schema = fs.readJsonSync(filepath.replace(/json$/, 'schema.json'))
      expect(Object.keys(schema.properties)).toEqual(['$schema', 'presets', 'defaults'])
    })

    it('should say the configurable options of each command, with the defaults of the app', () => {
      const { cli, filepath } = create({ kept: {} })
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
      const { file, cli, saved } = create({ kept: { defaults: { 'app search': {} } } })
      cli.renderHelp()
      expect(saved().defaults).toEqual({ 'app search': {} })
      file().update((current) => {
        return { ...current, presets: { md: '' } }
      })
      expect(saved().defaults).toEqual({ 'app search': {} })
      file().reset()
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
        .use(config({ filepath, history: { dirpath: upath.join(testDir, String(n), 'history') }, defaults: true }))
      cli.renderHelp()
      const file = () => {
        return configFileOf(cli) as ConfigFile<{ defaults: object }>
      }
      const message =
        'Invalid config.\n  defaults/app/name: Invalid option value --name <name>: Got `no`. Not that.'
      expect(() => {
        return file().restore('{"defaults":{"app":{"name":"no"}}}')
      }).toThrow(message)
      expect(() => {
        return file().update((current) => {
          return { ...current, defaults: { app: { name: 'b' } } }
        })
      }).toThrow('Accepted values: [`A`]')
      expect(file().load().defaults).toEqual({})
      expect(file().restore('{"defaults":{"app":{"name":"a"}}}').defaults).toEqual({ app: { name: 'a' } })
    })

    it('should answer a confirmation in advance, also of the config commands', async () => {
      const kept = { presets: { md: '' }, defaults: { 'app config reset': { yes: true } } }
      const { run, saved } = create({ kept })
      await run('config', 'reset')
      expect(saved()).toMatchObject({ presets: {}, defaults: {} })
    })

    it('should not take an option whose name every object has', async () => {
      const { cli } = bare(undefined, { defaults: true })
      const other = cli.addOption('--to-string').addOption('--pipe')
      other.renderHelp()
      const load = () => {
        return (configFileOf(other).restore('{"defaults":{"app":{"pipe":true}}}') as { defaults: object }).defaults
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
      expect((await run('stats')).result).toBe('counted')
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
        kept: { presets: { md: '' } },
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
      expect(saved().presets).toEqual({ md: '' })
    })

    it('should save what upgrade makes of a config of before, with the app in its hands', () => {
      const { cli, saved } = create({
        kept: { limit: 4 },
        upgrade: (content, app) => {
          const { limit, ...rest } = content as { limit?: number }
          const defaults = { 'app search': { sizes: [limit] } }
          return limit === undefined ? content : { ...rest, defaults, presets: { [app.cli.name]: '' } }
        },
      })
      cli.renderHelp()
      expect(saved()).toMatchObject({ defaults: { 'app search': { sizes: [4] } }, presets: { app: '' } })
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
        const { presets = {} } = config as { presets?: object }
        return 'seven' in presets ? [`presets/seven: not in ${cli.name}`] : []
      })
      const { run, file, saved } = create({ kept: { presets: { seven: '' } }, check })
      await expect(run('stats')).rejects.toThrow('Invalid config.\n  presets/seven: not in app')
      expect((await run('config', 'path')).output).toContain('config.json')
      expect(saved()).toEqual({ presets: { seven: '' } })
      file().reset()
      expect(() => {
        return file().update((current) => {
          return { ...current, presets: { seven: '' } }
        })
      }).toThrow('presets/seven')
      expect(saved().presets).toEqual({})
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
