import { CONFIG_FILEPATH } from '../src/constants'
import { CONFIG_HISTORY_DIRPATH } from '../src/constants'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

await vi.hoisted(async () => {
  await (await import('./helpers/useTempAppData')).useTempAppData()
})

// loaded here once, which the first test would else wait for
await import('../src/cli')

/** Runs a command on the file as it is, with a command line of its own: what loading changes is written then. */
async function loaded(text?: string) {
  if (text !== undefined) {
    fs.mkdirSync(upath.dirname(CONFIG_FILEPATH), { recursive: true })
    fs.writeFileSync(CONFIG_FILEPATH, text)
  }
  vi.resetModules()
  const { cli } = await import('../src/cli')
  vi.spyOn(console, 'log').mockImplementation(() => {})
  await cli.parseArgv(['config', 'path']).execute()
  return cli
}

const written = () => {
  return JSON.parse(fs.readFileSync(CONFIG_FILEPATH, 'utf8'))
}

describe('config', () => {
  beforeEach(() => {
    return removeWhenFree(upath.dirname(CONFIG_FILEPATH))
  })

  it('should have defaults alone, none set, its schema beside it, and keep a history', async () => {
    const cli = await loaded('{}')
    expect(written()).toEqual({ $schema: './config.schema.json', defaults: {} })
    expect(fs.existsSync(CONFIG_FILEPATH.replace(/json$/, 'schema.json'))).toBe(true)
    expect(fs.readdirSync(CONFIG_HISTORY_DIRPATH)).toHaveLength(2)
    expect(cli.parseArgv(['open']).opts).toEqual({ ideLaunchCommand: 'code' })
  })

  it('should list the mistakes of a config of before, and leave the file as it is', async () => {
    const before = '{"repoGlobs":"~/repos/*","defaults":{"open-repo open":{"nonsense":1}}}'
    fs.mkdirSync(upath.dirname(CONFIG_FILEPATH), { recursive: true })
    fs.writeFileSync(CONFIG_FILEPATH, before)
    vi.resetModules()
    const { cli } = await import('../src/cli')
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    await cli.parseArgv(['config', 'check']).execute()
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
    const printed = String(log.mock.calls.at(-1)![0])
    expect(printed).toContain('defaults/open-repo open/nonsense: ')
    expect(printed).toContain('defaults/open-repo open/repoGlobs: Expected array')
    expect(printed).toContain('(stops open-repo open)')
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(before)
    expect(fs.readdirSync(upath.dirname(CONFIG_FILEPATH))).toEqual([upath.basename(CONFIG_FILEPATH)])
  })

  it('should leave a config of before as it is for the help, the version and config check', async () => {
    const before = '{"repoGlobs":["~/repos/*"],"ideLaunchCommand":"vim"}'
    const dirpath = upath.dirname(CONFIG_FILEPATH)
    fs.mkdirSync(dirpath, { recursive: true })
    fs.writeFileSync(CONFIG_FILEPATH, before)
    vi.spyOn(console, 'log').mockImplementation(() => {})
    for (const argv of [['--help'], ['open', '--help'], ['config'], ['--version'], ['config', 'check']]) {
      vi.resetModules()
      const { cli } = await import('../src/cli')
      await cli.parseArgv(argv).execute()
      expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8'), argv.join(' ')).toBe(before)
      expect(fs.readdirSync(dirpath), argv.join(' ')).toEqual([upath.basename(CONFIG_FILEPATH)])
    }
  })

  it('should write nothing when there is none', async () => {
    const cli = await loaded()
    expect(cli.parseArgv(['open']).opts).toEqual({ ideLaunchCommand: 'code' })
    expect(fs.existsSync(upath.dirname(CONFIG_FILEPATH))).toBe(false)
  })

  it('should leave a config of the shape of now as it is written', async () => {
    const text = '{"defaults":{"open-repo open":{"repoGlobs":["~/repos/*"]}}}'
    const cli = await loaded(text)
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(text)
    expect(cli.parseArgv(['open']).opts).toMatchObject({ repoGlobs: ['~/repos/*'], ideLaunchCommand: 'code' })
  })

  it('should move each setting of a config of before to the option of open, and keep that one in the history', async () => {
    const before = '{"repoGlobs":["~/repos/*"],"ideLaunchCommand":"vim"}'
    const cli = await loaded(before)
    const defaults = { 'open-repo open': { repoGlobs: ['~/repos/*'], ideLaunchCommand: 'vim' } }
    expect(written()).toEqual({ $schema: './config.schema.json', defaults })
    expect(
      fs.readdirSync(CONFIG_HISTORY_DIRPATH).map((name) => {
        return fs.readFileSync(upath.join(CONFIG_HISTORY_DIRPATH, name), 'utf8')
      })
    ).toContain(before)
    expect(cli.parseArgv(['open']).opts).toMatchObject(defaults['open-repo open'])
  })

  it('should not keep a setting that is the default of open-repo', async () => {
    await loaded('{"repoGlobs":[],"ideLaunchCommand":"code"}')
    expect(written()).toEqual({ $schema: './config.schema.json', defaults: {} })
  })

  it('should let a default that the config has win over a setting', async () => {
    const defaults = { 'open-repo open': { ideLaunchCommand: 'vi' } }
    await loaded(JSON.stringify({ ideLaunchCommand: 'vim', defaults }))
    expect(written().defaults).toEqual(defaults)
  })

  it.each([
    ['"defaults":null', 'defaults: Expected object, got null'],
    ['"defaults":{"open-repo open":null}', 'defaults/open-repo open: Expected object, got null'],
  ])('should refuse a setting of before beside %s, and leave the file', async (written, message) => {
    const before = `{"ideLaunchCommand":"vim",${written}}`
    const cli = await loaded(before)
    await expect(cli.parseArgv(['open']).execute()).rejects.toThrow(message)
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(before)
  })

  it('should refuse a setting of before that is wrong, and leave the file', async () => {
    const before = '{"repoGlobs":"~/repos/*"}'
    const cli = await loaded(before)
    await expect(cli.parseArgv(['open']).execute()).rejects.toThrow('defaults/open-repo open/repoGlobs')
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(before)
  })
})
