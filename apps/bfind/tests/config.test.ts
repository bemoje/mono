import { CONFIG_FILEPATH } from '../src/constants'
import { CONFIG_HISTORY_DIRPATH } from '../src/constants'
import { CONFIG_HISTORY_MAX } from '../src/constants'
import { configFile } from '../src/config'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { indexedConfig } from '../src/config'
import { it } from 'vitest'
import { testConfig } from './helpers/testConfig'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

describe('configFile', () => {
  it('should be in the app data of bfind, and keep a history beside it', () => {
    configFile.load()
    expect(CONFIG_FILEPATH.startsWith(appData)).toBe(true)
    expect(fs.existsSync(CONFIG_FILEPATH)).toBe(true)
    expect(configFile.history).toMatchObject({ dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX })
    expect(configFile.history!.entries()).toHaveLength(1)
  })

  it('should leave a config that has every setting as it is written, until it is changed', () => {
    const full = { ...configFile.reset(), defaultActions: ['delete'] }
    const text = JSON.stringify(full)
    fs.writeFileSync(CONFIG_FILEPATH, text)
    expect(configFile.load()).not.toHaveProperty('defaultActions')
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(text)
    configFile.update((current) => {
      return { ...current, maxResults: 5 }
    })
    expect(fs.readJsonSync(CONFIG_FILEPATH)).not.toHaveProperty('defaultActions')
  })

  it('should keep a config of before byte for byte, and write a change of it in the same form', () => {
    const textWith = (maxResults: number) => {
      return `{
  "$schema": "./config.schema.json",
  "rootdirs": [
    "C:/repos"
  ],
  "rootdirsIncludePATH": false,
  "ignoreDirpathsRegex": [],
  "ignoreDirpathsGlob": [],
  "ignoreDirnamesRegex": [],
  "ignoreDirnamesGlob": [
    ".git"
  ],
  "ignoreFilepathsRegex": [],
  "ignoreFilepathsGlob": [],
  "ignoreFilenamesRegex": [],
  "ignoreFilenamesGlob": [],
  "ignoreFileExtensionsRegex": [],
  "ignoreFileExtensionsGlob": [],
  "caseInsensitive": true,
  "contentSearchMaxSizeMB": 1,
  "printScanErrors": false,
  "printScanIgnored": false,
  "reindexAfterMinutes": 10,
  "presets": {},
  "defaultPreset": "",
  "maxResults": ${maxResults}
}
`
    }
    fs.outputFileSync(CONFIG_FILEPATH, textWith(0))
    configFile.load()
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(textWith(0))
    configFile.update((config) => {
      return { ...config, maxResults: 5 }
    })
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(textWith(5))
  })

  it('should load the defaults before there is a config, with what the file sets after', () => {
    expect(configFile.load()).toMatchObject({ reindexAfterMinutes: 10, presets: {}, defaultPreset: '' })
    fs.outputJsonSync(CONFIG_FILEPATH, { reindexAfterMinutes: 3 })
    expect(configFile.load()).toMatchObject({ reindexAfterMinutes: 3, maxResults: 0 })
  })

  it('should load presets by their names, and not a name that starts with -, or has whitespace', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { 'docs': '-f docs', 'ts.src': '' } })
    expect(configFile.load().presets).toEqual({ 'docs': '-f docs', 'ts.src': '' })
    for (const name of ['-x', 'a b', '']) {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { [name]: '' } })
      expect(() => {
        return configFile.load()
      }, name).toThrow()
    }
  })

  it('should still load a config of before, which has the settings of the file types that are gone', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { ignoreTypes: ['ts'], types: { mine: ['*.x'] }, maxResults: 3 })
    expect(configFile.load()).toMatchObject({ maxResults: 3 })
  })

  it('should load a config that has default actions, and save it without them', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { defaultActions: ['delete'], maxResults: 3 })
    expect(configFile.load()).toMatchObject({ maxResults: 3 })
    expect(fs.readJsonSync(CONFIG_FILEPATH)).not.toHaveProperty('defaultActions')
  })

  it('should load a config that has relativeAtGitRoot, and save it without it', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { relativeAtGitRoot: true, maxResults: 3 })
    expect(configFile.load()).toMatchObject({ maxResults: 3 })
    expect(fs.readJsonSync(CONFIG_FILEPATH)).toMatchObject({ maxResults: 3 })
    expect(fs.readJsonSync(CONFIG_FILEPATH)).not.toHaveProperty('relativeAtGitRoot')
  })

  it('should have an empty default preset by default', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, {})
    expect(configFile.load().defaultPreset).toBe('')
  })
})

describe(indexedConfig.name, () => {
  it('should have the settings that decide what the index holds, and none of how it is searched', () => {
    const indexed = indexedConfig(testConfig())
    expect(Object.keys(indexed).sort()).toEqual(
      [
        'caseInsensitive',
        'ignoreDirnamesGlob',
        'ignoreDirnamesRegex',
        'ignoreDirpathsGlob',
        'ignoreDirpathsRegex',
        'ignoreFileExtensionsGlob',
        'ignoreFileExtensionsRegex',
        'ignoreFilenamesGlob',
        'ignoreFilenamesRegex',
        'ignoreFilepathsGlob',
        'ignoreFilepathsRegex',
        'rootdirs',
        'rootdirsIncludePATH',
      ].sort()
    )
  })

  it('should have each setting as the config has it', () => {
    const config = testConfig({ rootdirs: ['/a'], ignoreFilenamesGlob: ['*.x'] })
    expect(indexedConfig(config)).toMatchObject({ rootdirs: ['/a'], ignoreFilenamesGlob: ['*.x'] })
  })
})
