import { CONFIG_FILEPATH } from '../src/constants'
import { CONFIG_HISTORY_DIRPATH } from '../src/constants'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  await (await import('./helpers/useTempAppData')).useTempAppData()
})

/** Reads the file as it is, with a command line of its own: the config is read once, as it is first read. */
async function loaded(text?: string) {
  if (text !== undefined) {
    fs.mkdirSync(upath.dirname(CONFIG_FILEPATH), { recursive: true })
    fs.writeFileSync(CONFIG_FILEPATH, text)
  }
  vi.resetModules()
  const { cli } = await import('../src/cli')
  cli.renderHelp()
  return cli
}

const written = () => {
  return JSON.parse(fs.readFileSync(CONFIG_FILEPATH, 'utf8'))
}

describe('config', () => {
  beforeEach(() => {
    fs.rmSync(upath.dirname(CONFIG_FILEPATH), { recursive: true, force: true })
  })

  it('should have defaults alone, none set, its schema beside it, and keep a history', async () => {
    const cli = await loaded('{}')
    expect(written()).toEqual({ $schema: './config.schema.json', defaults: {} })
    expect(fs.existsSync(CONFIG_FILEPATH.replace(/json$/, 'schema.json'))).toBe(true)
    expect(fs.readdirSync(CONFIG_HISTORY_DIRPATH)).toHaveLength(2)
    expect(cli.parseArgv(['open']).opts).toEqual({ ideLaunchCommand: 'code' })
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
