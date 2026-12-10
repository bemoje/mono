import { CONFIG_FILEPATH } from '../constants'
import { afterAll } from 'vitest'
import { configFile } from '../config'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { indexedConfig } from '../config'
import { it } from 'vitest'
import { testConfig } from './helpers/testConfig'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => (await import('./helpers/useTempAppData')).useTempAppData())

afterAll(() => fs.removeSync(appData))

describe('configFile', () => {
  it('should be in the app data of bfind', () => {
    expect(configFile.filepath).toBe(CONFIG_FILEPATH)
    expect(CONFIG_FILEPATH.startsWith(appData)).toBe(true)
  })

  it('should load the defaults before there is a config, with what the file sets after', () => {
    expect(configFile.load()).toMatchObject({ reindexAfterMinutes: 10, defaultActions: ['ask', 'copyCommand'] })
    fs.outputJsonSync(CONFIG_FILEPATH, { reindexAfterMinutes: 3 })
    expect(configFile.load()).toMatchObject({ reindexAfterMinutes: 3, defaultActions: ['ask', 'copyCommand'] })
  })

  it('should not load a config with a default action that is not known', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { defaultActions: ['delete'] })
    expect(() => configFile.load()).toThrow()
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
        'ignoreTypes',
        'rootdirs',
        'rootdirsIncludePATH',
        'types',
      ].sort()
    )
  })

  it('should have each setting as the config has it', () => {
    const config = testConfig({ rootdirs: ['/a'], types: { mine: ['*.x'] } })
    expect(indexedConfig(config)).toMatchObject({ rootdirs: ['/a'], types: { mine: ['*.x'] } })
  })
})
