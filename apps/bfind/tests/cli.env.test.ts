import type { ICommand } from '@bemoje/cli/ICommand'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'
import { emptyWhenFree } from './helpers/emptyWhenFree'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

// no directory is walked
const buildIndex = vi.hoisted(() => {
  return vi.fn()
})
vi.mock('../src/actions/buildIndex/buildIndex', () => {
  return { buildIndex }
})

// loaded here once, which the first test would else wait for
await import('../src/cli')
const { CONFIG_FILEPATH } = await import('../src/constants')
const { indexDefaultsOf } = await import('../src/indexStore/indexDefaultsOf')

/** bfind with a config of the defaults and presets, which it reads once. */
const bfindWith = async (defaults: object = {}, presets: object = {}) => {
  fs.outputJsonSync(CONFIG_FILEPATH, { defaults, presets })
  vi.resetModules()
  return (await import('../src/cli')).cli
}

describe('the environment of bfind', () => {
  beforeEach(async () => {
    await emptyWhenFree(appData)
    buildIndex.mockReset()
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it.each([
    ['the developer', {}, undefined, [], 0],
    ['the config', { maxPromptResults: 3 }, undefined, [], 3],
    ['the variable', { maxPromptResults: 3 }, '4', [], 4],
    ['what is typed', { maxPromptResults: 3 }, '4', ['--max-prompt-results', '5'], 5],
  ])('should give the value of %s', async (_who, search, variable, typed, expected) => {
    const cli = await bfindWith({ 'bfind search': search })
    vi.stubEnv('BFIND_SEARCH_MAX_PROMPT_RESULTS', variable)

    expect(cli.parseArgv(['src', ...typed]).opts).toMatchObject({ maxPromptResults: expected })
  })

  it.each([
    ['MAX_PROMPT_RESULTS', '-3', '--max-prompt-results <n>'],
    ['MAX_PROMPT_RESULTS', '1.5', '--max-prompt-results <n>'],
    ['CONTENT_SEARCH_MAX_SIZE_MB', '-1', '--content-search-max-size-mb <n>'],
    ['REINDEX_AFTER_MINUTES', '-1', '--reindex-after-minutes <n>'],
    ['TEXT', '(', '-t, --text [regexes...]'],
  ])('should say that a refused value of BFIND_SEARCH_%s is from the environment', async (name, value, flags) => {
    const cli = await bfindWith()
    vi.stubEnv(`BFIND_SEARCH_${name}`, value)

    expect(cli.parseArgv(['src']).errors).toEqual([
      expect.stringContaining(`Invalid option value ${flags} from environment: `),
    ])
  })

  it('should add the variable and what is typed to a list of the config, or else to that of bfind', async () => {
    vi.stubEnv('BFIND_INDEX_IGNORE_DIRNAMES_GLOB', 'a, b')
    const typed = ['index', '--ignore-dirnames-glob', 'c']
    const configured = await bfindWith({ 'bfind index': { ignoreDirnamesGlob: ['mine'] } })
    expect(configured.parseArgv(typed).opts).toMatchObject({ ignoreDirnamesGlob: ['mine', 'a', 'b', 'c'] })

    const bare = await bfindWith()
    const { ignoreDirnamesGlob } = bare.parseArgv(typed).opts as { ignoreDirnamesGlob: string[] }
    expect(ignoreDirnamesGlob).toEqual(expect.arrayContaining(['node_modules', 'a', 'b', 'c']))
  })

  it('should start from the presets that the variable names, which are removed by the file alone', async () => {
    const cli = await bfindWith({}, { ts: '-e ts' })
    vi.stubEnv('BFIND_SEARCH_PRESETS', 'ts')
    expect(cli.parseArgv(['src']).opts).toMatchObject({ presets: ['ts'], ext: ['.ts'] })

    await cli.parseArgv(['presets', 'remove', 'ts']).execute()

    expect(fs.readJsonSync(CONFIG_FILEPATH).presets).toEqual({})
  })

  it('should name no option by a variable that the shell wrapper sets', async () => {
    const cli = await bfindWith()
    cli.renderHelp()
    const variablesOf = (cmd: ICommand): string[] => {
      const own = cmd.options.flatMap((option) => {
        return cli.plugins.env.variableOf(option, cmd) ?? []
      })
      return [...own, ...Object.values(cmd.commands).flatMap(variablesOf)]
    }

    const variables = variablesOf(cli)

    expect(variables).toContain('BFIND_INDEX_ROOTDIRS')
    expect(variables).not.toContain('BFIND_COMMAND_FILE')
    expect(variables).not.toContain('BFIND_SHELL')
  })

  it('should build the index by the variable, but not by a relative directory of it', async () => {
    const cli = await bfindWith()
    const absolute = upath.resolve('/repos')
    vi.stubEnv('BFIND_INDEX_ROOTDIRS', `${absolute},rel`)
    await expect(cli.parseArgv(['index']).execute()).rejects.toThrow(
      'Invalid option value --rootdirs [globs...] from environment: Got `rel`. Write it absolute'
    )
    expect(buildIndex).not.toHaveBeenCalled()

    // one that is typed takes its place
    await cli.parseArgv(['index', '--rootdirs', absolute]).execute()
    vi.stubEnv('BFIND_INDEX_ROOTDIRS', absolute)
    await cli.parseArgv(['index']).execute()

    const rootdirs = buildIndex.mock.calls.map(([recipe]) => {
      return recipe.settings.rootdirs
    })
    expect(rootdirs).toEqual([[absolute], [absolute]])
  })

  it('should build no index by a regex of a variable that is none, which a search leaves to the build', async () => {
    const cli = await bfindWith()
    vi.stubEnv('BFIND_INDEX_IGNORE_DIRNAMES_REGEX', '!(')

    await expect(cli.parseArgv(['index']).execute()).rejects.toThrow(
      'Invalid option value --ignore-dirnames-regex [regexes...] from environment: Invalid regular expression'
    )
    expect(buildIndex).not.toHaveBeenCalled()
    expect(() => {
      return indexDefaultsOf(cli.commands.index)
    }).not.toThrow()
  })
})
