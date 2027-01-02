import { Command } from '@bemoje/cli/Command'
import { afterAll } from 'vitest'
import { config } from '../src/config'
import { describe } from 'vitest'
import { env } from '@bemoje/cli/env'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const testDir = getTempDataPath(`cli-config-overrides-${randomUUID()}`)
let n = 0

type Hidden = {
  /** Hides `--ext` and `--cwd` from the config on the command `search`, which declares them. */
  onSearch?: boolean
}

// this app has presets, and the commands app > search > inner. Both search and
// inner declare options
function createApp(content: object, { onSearch }: Hidden = {}) {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  fs.outputJsonSync(filepath, content)
  const logged: string[] = []
  const log = (line: unknown) => {
    return void logged.push(stripVTControlCharacters(String(line)))
  }
  const cli = new Command('app')
    .setLogger({ log, info: log, warn: log, error: log, debug: log })
    .use(env({ prefix: 'ZZ_CLI_CONFIG_OVERRIDES' }))
    .use(config({ filepath, history: { dirpath: upath.join(dirpath, 'history') }, defaults: true, presets: true }))
    .addCommand('search', (cmd) => {
      const search = cmd
        .addOption('--ext [exts...]', { addsToDefault: true, defaultValue: ['md'] })
        .addOption('--cwd [dir]', { defaultValue: 'here' })
        .addOption('--depth [n]')
      if (onSearch) {
        search.overrideOption('ext', { hideFromConfig: true }).overrideOption('cwd', { hideFromConfig: true })
      }
      return search.addCommand('inner', (inner) => {
        return inner
          .addOption('--flat')
          .overrideOption('cwd', { hideFromConfig: true })
          .overrideOption('depth', { defaultValue: '9' })
          .setAction((opts) => {
            return opts
          })
      })
    })
  return {
    cli,
    filepath,
    saved: () => {
      return fs.readJsonSync(filepath)
    },
    run: async (...argv: string[]) => {
      logged.length = 0
      const result = await cli.parseArgv(argv).execute()
      return { result: result as Record<string, unknown>, logged: logged.join('\n') }
    },
  }
}

// the commands are app > search > open > again. open hides an option, and again
// shows it
function createSwitching(content: object) {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  fs.outputJsonSync(filepath, content)
  return new Command('app')
    .use(config({ filepath, history: { dirpath: upath.join(dirpath, 'history') }, defaults: true }))
    .addOption('--cwd [dir]', { defaultValue: 'here' })
    .addCommand('hides', (cmd) => {
      return cmd.overrideOption('cwd', { hideFromConfig: true }).addCommand('again', (again) => {
        return again.overrideOption('cwd', { hideFromConfig: false })
      })
    })
    .addCommand('plain')
}

const configured = { defaults: { 'app search': { cwd: 'there', depth: '3', ext: ['ts'] } } }

describe(`${config.name} with an option overridden`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should give it no config from the command that hides it down, until one takes it back', () => {
    const cwdOf = (...words: string[]) => {
      return createSwitching({ defaults: { app: { cwd: 'there' } } }).parseArgv(words).opts.cwd
    }
    expect(cwdOf('plain')).toBe('there')
    expect(cwdOf('hides')).toBe('here')
    expect(cwdOf('hides', 'again')).toBe('there')
  })

  it('should keep the config of the declaring command above an overridden default', async () => {
    const { result } = await createApp(configured).run('search', 'inner')
    expect(result).toMatchObject({ depth: '3', cwd: 'here', ext: ['ts'] })
  })

  it('should give an overridden default where the config says nothing', async () => {
    const { result } = await createApp({}).run('search', 'inner')
    expect(result).toMatchObject({ depth: '9' })
  })

  it('should write the list of a command that overrides its default under it, which holds there from then', async () => {
    const app = createApp({})
    const { inner } = app.cli.commands.search.commands
    inner.overrideOption('ext', { defaultValue: ['txt'] })
    expect((await app.run('search', 'inner')).result).toMatchObject({ ext: ['txt'] })
    expect(app.saved().defaults).toEqual({ 'app search': { ext: ['md'] }, 'app search inner': { ext: ['txt'] } })
    const { cli } = createApp(app.saved())
    cli.commands.search.commands.inner.overrideOption('ext', { defaultValue: ['txt'] })
    expect(cli.parseArgv(['search', 'inner']).opts).toMatchObject({ ext: ['txt'] })
    expect(cli.commands.search.commands.inner.renderHelp({ noColor: true })).toContain(
      '(default: [txt] from config'
    )
  })

  it('should show in the help of a command the default that holds on it', () => {
    const app = createApp(configured)
    const { search } = app.cli.commands
    const help = search.commands.inner.renderHelp({ noColor: true })
    expect(help).toContain('(default: here)')
    expect(help).toContain('(default: 3 from config)')
    expect(search.renderHelp({ noColor: true })).toContain('(default: there from config)')
  })

  it('should give no property to an option that its declaring command hides', async () => {
    const app = createApp(configured, { onSearch: true })
    const { logged } = await app.run('config', 'check')
    expect(logged).toContain('defaults/app search/cwd: Unexpected property')
    expect(logged).toContain('defaults/app search/ext: Unexpected property')
    process.exitCode = 0
  })

  it('should say and write the default that holds on the declaring command', async () => {
    const app = createApp({})
    app.cli.commands.search.overrideOption('depth', { defaultValue: '5' })
    app.cli.commands.search.overrideOption('ext', { defaultValue: ['txt'] })
    const { logged } = await app.run('config', 'defaults')
    expect(JSON.parse(logged)['app search']).toMatchObject({ cwd: 'here', depth: '5', ext: ['txt'] })
    await app.run('search', 'inner')
    expect(app.saved().defaults['app search'].ext).toEqual(['txt'])
  })

  it('should write no list out, and set no variable, for an option hidden where it is declared', async () => {
    const app = createApp({}, { onSearch: true })
    const { logged } = await app.run('config', 'defaults')
    expect(JSON.parse(logged)['app search']).not.toHaveProperty('ext')
    await app.run('search', 'inner')
    expect(app.saved().defaults?.['app search']?.ext).toBeUndefined()
    const { search } = app.cli.commands
    expect(app.cli.plugins.env.variableOf(search.options[1], search.commands.inner)).toBeUndefined()
  })

  describe('and presets', () => {
    const ofSearch = { p: '--cwd there --depth 2', named: '--depth 4', outer: '--presets p' }
    const withPresets = { presets: { 'app search': ofSearch } }

    it('should refuse a preset that is given and holds an option that the command hides', () => {
      const { cli } = createApp(withPresets)
      for (const name of ['p', 'outer']) {
        expect(cli.parseArgv(['search', 'inner', '-p', 'named', name]).errors).toEqual([
          `The preset ${name} cannot be used by "app search inner": it holds --cwd, which is hidden from the config there.`,
        ])
      }
      expect(cli.parseArgv(['search', 'inner', '-p', 'named']).errors).toBeUndefined()
    })

    it('should leave out what one of the default holds of an option that the command hides', async () => {
      const app = createApp({ ...withPresets, defaults: { 'app search inner': { presets: ['p'] } } })
      const { result } = await app.run('search', 'inner')
      expect(result).toMatchObject({ cwd: 'here', depth: '2' })
    })

    it('should refuse to save it for such a command', async () => {
      const app = createApp({})
      await expect(app.run('search', 'inner', '--cwd', 'x', '-s', 'mine')).rejects.toThrow(
        'A preset cannot hold --cwd'
      )
      await app.run('search', 'inner', '--depth', '1', '-s', 'mine')
      expect(app.saved().presets['app search inner']).toEqual({ mine: '--depth 1' })
    })

    it('should take the default of --presets as it holds on the command', async () => {
      const content = { ...withPresets, defaults: { 'app search inner': { presets: ['p'] } } }
      const app = createApp(content)
      const { inner } = app.cli.commands.search.commands
      expect((await app.run('search', 'inner')).result).toMatchObject({ depth: '2', presets: ['p'] })
      inner.overrideOption('presets', { hideFromConfig: true })
      expect((await app.run('search', 'inner')).result).toMatchObject({ depth: '9' })
      inner.overrideOption('presets', { defaultValue: ['named'] })
      expect((await app.run('search', 'inner')).result).toMatchObject({ depth: '4', presets: ['named'] })
    })

    it('should show the names of the presets where --presets is overridden', () => {
      const app = createApp(withPresets)
      const { inner } = app.cli.commands.search.commands
      inner.overrideOption('presets', { description: 'Mine.' })
      expect(inner.renderHelp({ noColor: true })).toMatch(/Mine\.\s+\(choices: p, named/)
    })
  })
})
