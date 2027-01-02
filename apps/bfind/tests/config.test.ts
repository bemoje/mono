import { CONFIG_FILEPATH } from '../src/constants'
import { CONFIG_HISTORY_DIRPATH } from '../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { indexRecipeOf } from '../src/actions/buildIndex/indexRecipeOf'
import { INDEX_VERSION } from '../src/indexStore/INDEX_VERSION'
import { it } from 'vitest'
import { IGNORED_BY_DEFAULT_BEFORE } from './helpers/ignoredByDefaultBefore'
import { testIndexOptions } from './helpers/testIndexOptions'
import upath from 'upath'
import { vi } from 'vitest'
import { wordsToBuildAnew } from '../src/indexStore/wordsToBuildAnew'
import { emptyWhenFree } from './helpers/emptyWhenFree'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

// no directory is walked: a build is refused here, or not run
vi.mock('../src/actions/buildIndex/buildIndex', () => {
  return { buildIndex: vi.fn() }
})

// loaded here once, which the first test would else wait for
await import('../src/cli')

/** Runs a command on the file as it is, with a command line of its own: what loading changes is written then. */
async function loaded() {
  vi.resetModules()
  const { cli } = await import('../src/cli')
  await cli.parseArgv(['config', 'path']).execute()
  return cli
}

async function withConfig(content: object) {
  fs.outputJsonSync(CONFIG_FILEPATH, content)
  return loaded()
}

const written = () => {
  return fs.readJsonSync(CONFIG_FILEPATH)
}

const copies = () => {
  return fs.readdirSync(CONFIG_HISTORY_DIRPATH).map((name) => {
    return fs.readFileSync(upath.join(CONFIG_HISTORY_DIRPATH, name), 'utf8')
  })
}

/** The lists of `bfind index` that add to their default, each with that of bfind on this platform. */
const listsOfBfind = () => {
  const lists = testIndexOptions().filter(({ addsToDefault }) => {
    return addsToDefault
  })
  return Object.fromEntries(
    lists.map(({ name, defaultValue }) => {
      return [name, defaultValue]
    })
  )
}

describe('config', () => {
  beforeEach(async () => {
    await emptyWhenFree(appData)
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should move the one list of presets under the search, and keep the one before', async () => {
    const before = { presets: { ts: '-e ts' }, defaults: { 'bfind search': { presets: ['ts'] } } }
    const cli = await withConfig(before)

    expect(written().presets).toEqual({ 'bfind search': { ts: '-e ts' } })
    const kept = copies().map((text) => {
      return JSON.parse(text)
    })
    expect(kept).toContainEqual(before)
    expect(cli.parseArgv(['src']).opts).toMatchObject({ presets: ['ts'], ext: ['.ts'] })
  })

  it('should not move the presets of a config with a mistake elsewhere, which a search still reads', async () => {
    const before = { presets: { ts: '-e ts' }, defaults: { 'bfind index': { rootdirs: ['rel'] } } }
    fs.outputJsonSync(CONFIG_FILEPATH, before)
    vi.resetModules()
    const { cli } = await import('../src/cli')

    expect(cli.parseArgv(['src', '-p', 'ts']).opts).toMatchObject({ ext: ['.ts'] })
    await expect(cli.parseArgv(['presets', 'set', 'md', '-e', 'md']).execute()).rejects.toThrow(
      'defaults/bfind index/include'
    )
    expect(written()).toEqual(before)
  })

  it('should be in the app data of bfind, and keep a history beside it', async () => {
    await withConfig({})
    expect(CONFIG_FILEPATH.startsWith(appData)).toBe(true)
    expect(written()).toMatchObject({ defaults: {}, presets: {} })
    expect(CONFIG_HISTORY_DIRPATH.startsWith(appData)).toBe(true)
    expect(copies()).toHaveLength(2)
  })

  it('should write nothing when there is none and nothing is saved', async () => {
    const cli = await loaded()
    for (const argv of [[], ['--version'], ['presets'], ['config', 'history']]) {
      await cli.parseArgv(argv).execute()
    }
    expect(fs.readdirSync(appData)).toEqual([])
  })

  it('should leave a config of the shape of now that holds the lists as it is written', async () => {
    const index = { ...listsOfBfind(), ignore: ['mine/'] }
    const text = JSON.stringify({ defaults: { 'bfind index': index }, presets: {} })
    fs.outputFileSync(CONFIG_FILEPATH, text)
    await loaded()
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(text)
  })

  it('should write the lists that add where they are not set, by which the same is indexed', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { defaults: { 'bfind index': { ignoreRegex: ['mine'] } } })
    vi.resetModules()
    const { cli } = await import('../src/cli')
    const before = cli.parseArgv(['index']).opts

    await cli.parseArgv(['config', 'path']).execute()

    expect(written().defaults).toEqual({ 'bfind index': { ...listsOfBfind(), ignoreRegex: ['mine'] } })
    expect(cli.parseArgv(['index']).opts).toEqual(before)
  })

  it('should list the mistakes of a config of before, and leave the file as it is', async () => {
    const before = JSON.stringify({ rootdirs: ['rel'], presets: { bad: 1 } })
    fs.outputFileSync(CONFIG_FILEPATH, before)
    vi.resetModules()
    const { cli } = await import('../src/cli')
    await cli.parseArgv(['config', 'check']).execute()
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
    const printed = String(vi.mocked(console.log).mock.calls.at(-1)![0])
    expect(printed).toContain(
      'presets/bfind search/bad: Expected string, got 1 (stops bfind search, bfind presets, '
    )
    expect(printed).toContain('defaults/bfind index/include: Got `rel`.')
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(before)
    expect(fs.readdirSync(appData)).toEqual([upath.basename(CONFIG_FILEPATH)])
  })

  it('should leave a config of before as it is for the help, the version and config check', async () => {
    const before = JSON.stringify({ rootdirs: ['C:/repos'], defaultPreset: '-n', presets: { docs: '-f docs' } })
    fs.outputFileSync(CONFIG_FILEPATH, before)
    for (const argv of [
      [],
      ['search'],
      ['--help'],
      ['search', '--help'],
      ['search', '-p', 'docs', '--help'],
      ['index', '--help'],
      ['shell'],
      ['--version'],
      ['src', '--version'],
      ['config', 'check'],
    ]) {
      vi.resetModules()
      const { cli } = await import('../src/cli')
      await cli.parseArgv(argv).execute()
      expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8'), argv.join(' ')).toBe(before)
      expect(fs.readdirSync(appData), argv.join(' ')).toEqual([upath.basename(CONFIG_FILEPATH)])
    }
  })

  it('should list each number that a search would refuse, at its entry', async () => {
    const search = { maxPromptResults: 2.5, contentSearchMaxSizeMb: -1, reindexAfterMinutes: -1 }
    fs.outputJsonSync(CONFIG_FILEPATH, { defaults: { 'bfind search': search } })
    const { cli } = await import('../src/cli')
    await cli.parseArgv(['config', 'check']).execute()
    process.exitCode = undefined
    expect(String(vi.mocked(console.log).mock.calls.at(-1)![0]).split('\n')).toEqual([
      'defaults/bfind search/maxPromptResults: --max-prompt-results takes a whole number: Got `2.5`. (stops bfind search)',
      'defaults/bfind search/contentSearchMaxSizeMb: --content-search-max-size-mb takes no number below zero: Got `-1`. (stops bfind search)',
      'defaults/bfind search/reindexAfterMinutes: --reindex-after-minutes takes no number below zero: Got `-1`. (stops bfind search)',
    ])
  })

  it('should name a value of before that cannot be moved, which stops the search, and write nothing', async () => {
    const before = JSON.stringify({ presets: { bad: '/|a', old: '-b /|a' } })
    fs.outputFileSync(CONFIG_FILEPATH, before)
    const { cli } = await import('../src/cli')
    await cli.parseArgv(['config', 'check']).execute()
    process.exitCode = undefined
    expect(String(vi.mocked(console.log).mock.calls.at(-1)![0])).toContain(
      'presets/bfind search/old: It has /|a, which cannot be moved'
    )
    await expect(cli.parseArgv(['src']).execute()).rejects.toThrow('It has /|a')
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(before)
  })

  it('should say that a preset that cannot be parsed stops every search, which it does', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { old: '-R' } })
    const { cli } = await import('../src/cli')
    await cli.parseArgv(['config', 'check']).execute()
    process.exitCode = undefined
    const printed = String(vi.mocked(console.log).mock.calls.at(-1)![0])
    expect(printed).toContain(
      'presets/bfind search/old: The preset old cannot be parsed: Unknown option -R (stops bfind search)\n'
    )
    expect(printed).toContain('Remove -R: ')
    await expect(cli.parseArgv(['src']).execute()).rejects.toThrow('The preset old cannot be parsed')
  })

  it('should list a preset with a number that a search refuses, which stops what names it', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { bad: '--max-prompt-results -1' } })
    const { cli } = await import('../src/cli')
    await cli.parseArgv(['config', 'check']).execute()
    process.exitCode = undefined
    const message = '--max-prompt-results takes no number below zero: Got `-1`.'
    expect(String(vi.mocked(console.log).mock.calls.at(-1)![0])).toBe(
      `presets/bfind search/bad: ${message} (stops only a command line that names it)`
    )
    await expect(cli.parseArgv(['src', '-p', 'bad']).execute()).rejects.toThrow(message)
  })

  it('should save a config of before in the new shape, and keep the one of before in the history', async () => {
    const before = JSON.stringify({ rootdirs: ['C:/repos'], defaultPreset: '-n', maxResults: 3 })
    fs.outputFileSync(CONFIG_FILEPATH, before)
    const cli = await loaded()
    expect(written()).toMatchObject({
      defaults: {
        'bfind index': { include: ['C:/repos'] },
        'bfind search': { lineNumbers: true, maxPromptResults: 3 },
      },
    })
    for (const name of ['rootdirs', 'defaultPreset', 'maxResults']) {
      expect(written(), name).not.toHaveProperty(name)
    }
    expect(copies()).toContain(before)
    expect(cli.parseArgv(['src']).opts).toMatchObject({ lineNumbers: true, maxPromptResults: 3 })
  })

  it.each([
    ['at the top', { ignoreDirnamesRegex: ['^x'], maxResults: 3 }],
    ['under the defaults', { defaults: { 'bfind index': { ignoreDirnamesRegex: ['^x'] } }, maxResults: 3 }],
  ])('should not move a regex of a part of a path %s, and stop the build alone', async (_what, content) => {
    const before = JSON.stringify(content)
    fs.outputFileSync(CONFIG_FILEPATH, before)
    vi.resetModules()
    const { cli } = await import('../src/cli')

    await cli.parseArgv(['config', 'check']).execute()
    process.exitCode = undefined
    const printed = String(vi.mocked(console.log).mock.calls.at(-1)![0])
    expect(printed).toMatch(/^defaults\/bfind index\/ignoreDirnamesRegex: .*ignoreRegex.*\(stops bfind index\)$/)
    expect(cli.parseArgv(['src']).opts).toMatchObject({ maxPromptResults: 3 })
    await expect(cli.parseArgv(['index']).execute()).rejects.toThrow('ignoreDirnamesRegex')
    await expect(cli.parseArgv(['presets', 'set', 'a', '-n']).execute()).rejects.toThrow('ignoreDirnamesRegex')
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(before)
  })

  it('should move the ignore lists into ignore as the config loads, and keep the one before', async () => {
    const before = JSON.stringify({ ignoreFileExtensionsGlob: ['log'] })
    fs.outputFileSync(CONFIG_FILEPATH, before)
    await loaded()
    expect(written().defaults['bfind index'].ignore).toContain('?*.log')
    expect(written()).not.toHaveProperty('ignoreFileExtensionsGlob')
    expect(copies()).toContain(before)
  })

  it.each([
    ['ignore nothing, as its empty lists did', { ignoreDirnamesGlob: [], ignoreDirpathsGlob: [] }, []],
    ['say nothing, where the config has them', {}, IGNORED_BY_DEFAULT_BEFORE],
  ])('should %s, for an index of before of a config of before', async (_what, lists, ignore) => {
    const cli = await withConfig({ ...lists, maxResults: 3 })
    const dirpath = upath.join(appData, 'index-of-before')
    fs.outputJsonSync(upath.join(dirpath, 'config.json'), {})

    expect(written().defaults['bfind index'].ignore).toEqual(ignore)
    expect(wordsToBuildAnew(dirpath, cli.commands.index)).toEqual([])
  })

  it('should name what bfind ignored by default for an index of before, also where a variable adds to it', async () => {
    vi.stubEnv('BFIND_INDEX_IGNORE', 'mine/')
    const cli = await withConfig({})
    const dirpath = upath.join(appData, 'index-of-before')
    fs.outputJsonSync(upath.join(dirpath, 'config.json'), {})

    expect(wordsToBuildAnew(dirpath, cli.commands.index)).toEqual([
      '--ignored-by-default-before',
      ...IGNORED_BY_DEFAULT_BEFORE,
    ])
    vi.unstubAllEnvs()
  })

  it.each([
    ['end', ['mine/'], []],
    // bfind writes that one by itself
    ['not end, when it is empty,', [], ['--ignored-by-default-before', 'node_modules/']],
  ])('should %s what an index of before carries by the list of the config', async (_what, ignore, kept) => {
    const cli = await withConfig({ defaults: { 'bfind index': { ignore } } })
    const given = ['--ignore', 'typed/', '--ignored-by-default-before', 'node_modules/']
    const dirpath = upath.join(appData, 'index-of-now')
    fs.outputJsonSync(upath.join(dirpath, 'config.json'), { version: INDEX_VERSION, given })

    const words = wordsToBuildAnew(dirpath, cli.commands.index)

    expect(words).toEqual(['--ignore', 'typed/', ...kept])
    const { settings } = indexRecipeOf({ cmd: cli.commands.index, argv: words })
    expect(settings.ignore).toEqual([...ignore, 'typed/', ...kept.slice(1)])
  })

  it('should restore a config of before in the new shape', async () => {
    const source = upath.join(appData, 'before.json')
    fs.outputJsonSync(source, { printScanErrors: true, reindexAfterMinutes: 3 })
    const cli = await loaded()
    await cli.parseArgv(['config', 'restore', source, '--yes']).execute()
    expect(written().defaults).toEqual({
      'bfind index': { ...listsOfBfind(), ignore: IGNORED_BY_DEFAULT_BEFORE, printScanErrors: true },
      'bfind search': { reindexAfterMinutes: 3 },
    })
  })

  it('should load presets by their names, and not a name that starts with -, or has whitespace', async () => {
    const cli = await withConfig({ presets: { 'docs': '-f docs', 'ts.src': '' } })
    await expect(cli.parseArgv(['presets']).execute()).resolves.toBeUndefined()
    for (const name of ['-x', 'a b', '']) {
      const refused = await withConfig({ presets: { [name]: '' } })
      await expect(refused.parseArgv(['presets']).execute(), name).rejects.toThrow('Invalid config.')
    }
  })

  it('should still load a config of before, which has the settings of the file types that are gone', async () => {
    const cli = await withConfig({ ignoreTypes: ['ts'], types: { mine: ['*.x'] }, maxResults: 3 })
    expect(cli.parseArgv(['src']).opts).toMatchObject({ maxPromptResults: 3 })
    expect(written()).toMatchObject({ ignoreTypes: ['ts'] })
  })

  it.each([
    ['default actions', { defaultActions: ['delete'] }],
    ['relativeAtGitRoot', { relativeAtGitRoot: true }],
  ])('should load a config that has %s, and save it without', async (_what, removed) => {
    const cli = await withConfig({ ...removed, maxResults: 3 })
    expect(cli.parseArgv(['src']).opts).toMatchObject({ maxPromptResults: 3 })
    expect(Object.keys(written())).not.toContain(Object.keys(removed)[0])
  })
})
