import { Command } from '@bemoje/cli/Command'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { config } from '../src/config'
import { describe } from 'vitest'
import { env } from '@bemoje/cli/env'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'
import { vi } from 'vitest'

const testDir = getTempDataPath(`cli-config-parts-${randomUUID()}`)
let n = 0

/**
 * An app with presets, and the commands app > search > middle > leaf and app > search > other. All but middle and leaf
 * declare an option.
 */
function create(content: object = {}) {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  fs.outputJsonSync(filepath, content)
  const logged: string[] = []
  const log = (line: unknown) => {
    return void logged.push(stripVTControlCharacters(String(line)))
  }
  const cli = new Command('app')
    .setLogger({ log, info: log, warn: log, error: log, debug: log })
    .addOption('--level <level>', { defaultValue: 'info' })
    .use(env({ prefix: 'ZZ_CLI_CONFIG_PARTS' }))
    .use(config({ filepath, history: { dirpath: upath.join(dirpath, 'history') }, defaults: true, presets: true }))
    .addCommand('search', (cmd) => {
      return cmd
        .addOption('--depth <n>', { type: 'number', defaultValue: 1 })
        .addOption('--ext [exts...]', { addsToDefault: true, defaultValue: ['md'] })
        .addCommand('middle', (middle) => {
          return middle.addCommand('leaf', (leaf) => {
            return leaf.setAction((opts) => {
              return opts
            })
          })
        })
        .addCommand('other', (other) => {
          return other.addOption('--flat').setAction((opts) => {
            return opts
          })
        })
    })
  const { search } = cli.commands
  const { middle, other } = search.commands
  return {
    cli,
    search,
    middle,
    leaf: middle.commands.leaf,
    other,
    saved: () => {
      return fs.readJsonSync(filepath)
    },
    schemaParts: () => {
      return fs.readJsonSync(filepath.replace(/json$/, 'schema.json')).properties.defaults.properties
    },
    optsOf: (...words: string[]) => {
      return cli.parseArgv(words).opts as Record<string, unknown>
    },
    run: async (...argv: string[]) => {
      logged.length = 0
      const result = await cli.parseArgv(argv).execute()
      return { result: result as Record<string, unknown>, logged: logged.join('\n') }
    },
  }
}

const HELP = { noColor: true } as const

const depths = (defaults: Record<string, number>) => {
  return Object.fromEntries(
    Object.entries(defaults).map(([key, depth]) => {
      return [key, { depth }]
    })
  )
}

const NESTED = { defaults: depths({ 'app search': 2, 'app search middle': 3 }) } as const

describe(`${config.name}() with an inherited option in the part of a command`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })
  afterEach(() => {
    process.exitCode = undefined
    vi.unstubAllEnvs()
  })

  it('should let the nearest part win up to the declaring command, below it until it is set again', () => {
    const { optsOf } = create(NESTED)
    expect(optsOf('search')).toMatchObject({ depth: 2 })
    expect(optsOf('search', 'middle')).toMatchObject({ depth: 3 })
    expect(optsOf('search', 'middle', 'leaf')).toMatchObject({ depth: 3 })
    expect(optsOf('search', 'other')).toMatchObject({ depth: 2 })
    const again = create({ defaults: depths({ 'app search middle': 3, 'app search middle leaf': 4 }) })
    expect(again.optsOf('search', 'middle', 'leaf')).toMatchObject({ depth: 4 })
    expect(again.optsOf('search', 'middle')).toMatchObject({ depth: 3 })
    expect(again.optsOf('search')).toMatchObject({ depth: 1 })
  })

  it('should take an option of the root from a part below, which goes after the variable and what is typed', () => {
    const { optsOf } = create({ defaults: { 'app': { level: 'warn' }, 'app search middle': { level: 'error' } } })
    expect(optsOf('search')).toMatchObject({ level: 'warn' })
    expect(optsOf('search', 'middle', 'leaf')).toMatchObject({ level: 'error' })
    expect(optsOf('search', 'middle', 'leaf', '--level', 'typed')).toMatchObject({ level: 'typed' })
    vi.stubEnv('ZZ_CLI_CONFIG_PARTS_LEVEL', 'variable')
    expect(optsOf('search', 'middle', 'leaf')).toMatchObject({ level: 'variable' })
  })

  it('should show in the help of each command the default that holds on it', () => {
    const { search, middle, leaf, other } = create(NESTED)
    const shown = [search, middle, leaf, other].map((cmd) => {
      return /--depth <n>.*default: (\d)/.exec(cmd.renderHelp(HELP))?.[1]
    })
    expect(shown).toEqual(['2', '3', '3', '2'])
  })

  it('should list the inherited options in the schema and in config defaults, with what holds', async () => {
    const app = create(NESTED)
    const { logged } = await app.run('config', 'defaults')
    const printed = JSON.parse(logged)
    expect(printed['app search middle leaf']).toEqual({ level: 'info', depth: 3, ext: ['md'] })
    expect(printed['app search other']).toMatchObject({ depth: 2, flat: false })
    await app.run('config', 'path')
    const leaf = app.schemaParts()['app search middle leaf'].properties
    expect(Object.keys(leaf)).toEqual(['level', 'depth', 'ext'])
    expect(leaf.depth).toMatchObject({ default: 1 })
  })

  it('should refuse an option in the part of a command that hides it, and take it again where it is shown', async () => {
    const app = create({
      defaults: depths({ 'app search': 2, 'app search middle': 3, 'app search middle leaf': 4 }),
    })
    app.middle.overrideOption('depth', { hideFromConfig: true })
    app.leaf.overrideOption('depth', { hideFromConfig: false })
    const { logged } = await app.run('config', 'check')
    expect(logged).toMatch(
      /^defaults\/app search middle\/depth: Unexpected property.* \(stops app search middle\)$/
    )
    expect(app.optsOf('search', 'middle')).toMatchObject({ depth: 1 })
    expect(app.optsOf('search', 'middle', 'leaf')).toMatchObject({ depth: 4 })
  })

  it('should give what is hidden where it is declared the config from where it is shown, and no variable', () => {
    const app = create({ defaults: depths({ 'app search middle': 3 }) })
    app.search.overrideOption('depth', { hideFromConfig: true })
    app.middle.overrideOption('depth', { hideFromConfig: false })
    vi.stubEnv('ZZ_CLI_CONFIG_PARTS_SEARCH_DEPTH', '9')
    expect(app.optsOf('search', 'middle', 'leaf')).toMatchObject({ depth: 3 })
    expect(app.optsOf('search')).toMatchObject({ depth: 1 })
    expect(app.cli.parseArgv(['search', 'middle', 'leaf']).errors).toBeUndefined()
  })

  it('should stop by a mistake in a part that command, and below it what declares an option', async () => {
    const app = create({
      defaults: { 'app search': { level: 1 }, 'app search middle': { depth: 'x' }, 'app config': { level: 1 } },
    })
    const { logged } = await app.run('config', 'check')
    expect(logged).toMatch(/^defaults\/app search\/level: .+ \(stops app search, app search other\)$/m)
    expect(logged).toMatch(/^defaults\/app search middle\/depth: .+ \(stops app search middle\)$/m)
    expect(logged).toMatch(/^defaults\/app config\/level: .+ \(stops no command\)$/m)
    await expect(app.run('search', 'other')).rejects.toThrow('defaults/app search/level')
    await expect(app.run('search', 'middle')).rejects.toThrow('defaults/app search middle/depth')
    await expect(app.run('search', 'middle', 'leaf')).resolves.toMatchObject({ result: { depth: 1 } })
  })

  it('should write the list of a command that overrides its default under it, and under none below', async () => {
    const app = create()
    app.middle.overrideOption('ext', { defaultValue: ['txt'] })
    await app.run('search', 'middle', 'leaf')
    expect(app.saved().defaults).toEqual({
      'app search': { ext: ['md'] },
      'app search middle': { ext: ['txt'] },
    })
    expect(app.optsOf('search', 'middle', 'leaf')).toMatchObject({ ext: ['txt'] })
  })

  describe('and a list that adds to its default, overridden', () => {
    type App = ReturnType<typeof create>

    // gives the value on the leaf at the first run, and at a second run with
    // what the first wrote into the config
    const extsOfTwoRuns = async (override: (app: App) => void, content?: object) => {
      const first = create(content)
      override(first)
      const { result } = await first.run('search', 'middle', 'leaf')
      const { defaults } = first.saved()
      const second = create({ defaults })
      override(second)
      return { exts: [result.ext, second.optsOf('search', 'middle', 'leaf').ext], defaults }
    }

    it('should write it where it is shown again below the command that hides and overrides it', async () => {
      const { exts, defaults } = await extsOfTwoRuns(({ middle, leaf }) => {
        middle.overrideOption('ext', { defaultValue: ['txt'], hideFromConfig: true })
        leaf.overrideOption('ext', { hideFromConfig: false })
      })
      expect(exts).toEqual([['txt'], ['txt']])
      expect(defaults).toEqual({ 'app search': { ext: ['md'] }, 'app search middle leaf': { ext: ['txt'] } })
    })

    it('should not write it below a part that sets it, which holds there', async () => {
      const set = { 'app search': { ext: ['mine'] } }
      const { exts, defaults } = await extsOfTwoRuns(
        ({ middle }) => {
          middle.overrideOption('ext', { defaultValue: ['txt'] })
        },
        { defaults: set }
      )
      expect(exts).toEqual([['mine'], ['mine']])
      expect(defaults).toEqual(set)
    })

    it('should write it where it is first shown when the declaring command hides it', async () => {
      const { exts, defaults } = await extsOfTwoRuns(({ search, middle }) => {
        search.overrideOption('ext', { hideFromConfig: true })
        middle.overrideOption('ext', { hideFromConfig: false })
      })
      expect(exts).toEqual([['md'], ['md']])
      expect(defaults).toEqual({ 'app search middle': { ext: ['md'] } })
    })
  })

  describe('and presets', () => {
    const presets = { 'app search': { two: '--depth 2' } }

    it('should give none to a command that declares no option, whatever a part above names', async () => {
      const app = create({ presets, defaults: { 'app search': { presets: ['two'] } } })
      expect((await app.run('search', 'middle', 'leaf')).result).toMatchObject({ depth: 1 })
      expect(app.cli.parseArgv(['search', 'middle', 'leaf', '-p', 'two']).errors).toContain('Unknown option -p')
      expect(app.leaf.renderHelp({ noColor: true })).not.toContain('--presets')
      await expect(app.run('search', 'middle', '--depth', '3', '-s', 'mine')).rejects.toThrow('Unknown option -s')
    })

    it('should start a command from those that its part names, and keep what a preset may hold', async () => {
      const app = create({ presets, defaults: { 'app search other': { presets: ['two'] } } })
      expect((await app.run('search', 'other')).result).toMatchObject({ depth: 2, presets: ['two'] })
      expect(app.optsOf('search')).toMatchObject({ depth: 1 })
      await app.run('search', 'other', '--level', 'x', '--depth', '3', '-s', 'mine')
      expect(app.saved().presets['app search other']).toEqual({ mine: '--depth 3' })
    })

    it('should check the default that a part below names, and not let a preset of it be removed', async () => {
      const app = create({ presets, defaults: { 'app search other': { presets: ['two', 'gone'] } } })
      const { logged } = await app.run('config', 'check')
      expect(logged).toMatch(
        /^defaults\/app search other\/presets: .+ \(stops app search other when no preset is named\)$/
      )
      await expect(app.run('presets', 'remove', '-c', 'search', 'two')).rejects.toThrow(
        'named by the default of --presets'
      )
    })
  })
})
