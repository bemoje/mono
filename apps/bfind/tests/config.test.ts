import { CONFIG_FILEPATH } from '../src/constants'
import { CONFIG_HISTORY_DIRPATH } from '../src/constants'
import { CONFIG_HISTORY_MAX } from '../src/constants'
import { beforeAll } from 'vitest'
import { cli } from '../src/cli'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { Config } from '../src/config'
import { configFileOf } from '@bemoje/cli-config/configFileOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

const file = () => {
  return configFileOf(cli) as ConfigFile<Config>
}

describe('config', () => {
  // the config is made of the commands
  beforeAll(() => {
    cli.renderHelp()
  })

  it('should be in the app data of bfind, and keep a history beside it', () => {
    file().load()
    expect(CONFIG_FILEPATH.startsWith(appData)).toBe(true)
    expect(fs.existsSync(CONFIG_FILEPATH)).toBe(true)
    expect(file().history).toMatchObject({ dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX })
    expect(file().history!.entries()).toHaveLength(1)
  })

  it('should leave a config of the shape of now as it is written, until it is changed', () => {
    const text = JSON.stringify(file().reset())
    fs.writeFileSync(CONFIG_FILEPATH, text)
    file().load()
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(text)
  })

  it('should save a config of before in the new shape, and keep the one of before in the history', () => {
    const before = JSON.stringify({ rootdirs: ['C:/repos'], defaultPreset: '-n', maxResults: 3 })
    fs.outputFileSync(CONFIG_FILEPATH, before)
    const saved = {
      maxResults: 3,
      defaults: { 'bfind index': { rootdirs: ['C:/repos'] }, 'bfind search': { lineNumbers: true } },
    }
    expect(file().load()).toMatchObject(saved)
    const written = fs.readJsonSync(CONFIG_FILEPATH)
    expect(written).toMatchObject(saved)
    expect(written).not.toHaveProperty('rootdirs')
    expect(written).not.toHaveProperty('defaultPreset')
    const copies = file()
      .history!.entries()
      .map((entry) => {
        return entry.read()
      })
    expect(copies).toContain(before)
  })

  it('should restore a config of before in the new shape', () => {
    file().restore(JSON.stringify({ printScanErrors: true }))
    expect(fs.readJsonSync(CONFIG_FILEPATH).defaults).toEqual({ 'bfind index': { printScanErrors: true } })
  })

  it('should load the defaults before there is a config, with what the file sets after', () => {
    expect(file().load()).toMatchObject({ reindexAfterMinutes: 10, presets: {} })
    fs.outputJsonSync(CONFIG_FILEPATH, { reindexAfterMinutes: 3 })
    expect(file().load()).toMatchObject({ reindexAfterMinutes: 3, maxResults: 0 })
  })

  it('should load presets by their names, and not a name that starts with -, or has whitespace', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { 'docs': '-f docs', 'ts.src': '' } })
    expect(file().load().presets).toEqual({ 'docs': '-f docs', 'ts.src': '' })
    for (const name of ['-x', 'a b', '']) {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { [name]: '' } })
      expect(() => {
        return file().load()
      }, name).toThrow()
    }
  })

  it('should still load a config of before, which has the settings of the file types that are gone', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { ignoreTypes: ['ts'], types: { mine: ['*.x'] }, maxResults: 3 })
    expect(file().load()).toMatchObject({ maxResults: 3 })
  })

  it('should load a config that has default actions, and save it without them', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { defaultActions: ['delete'], maxResults: 3 })
    expect(file().load()).toMatchObject({ maxResults: 3 })
    expect(fs.readJsonSync(CONFIG_FILEPATH)).not.toHaveProperty('defaultActions')
  })

  it('should load a config that has relativeAtGitRoot, and save it without it', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { relativeAtGitRoot: true, maxResults: 3 })
    expect(file().load()).toMatchObject({ maxResults: 3 })
    expect(fs.readJsonSync(CONFIG_FILEPATH)).toMatchObject({ maxResults: 3 })
    expect(fs.readJsonSync(CONFIG_FILEPATH)).not.toHaveProperty('relativeAtGitRoot')
  })
})
