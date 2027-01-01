import { CONFIG_FILEPATH } from '../src/constants'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { loadConfig } from '../src/loadConfig'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

describe(loadConfig.name, () => {
  beforeEach(() => {
    return fs.emptyDirSync(appData)
  })

  it('should give the config when every preset can be read', () => {
    const presets = { docs: '-f docs', regex: `-t '/a b/i' -A -c` }
    fs.outputJsonSync(CONFIG_FILEPATH, { maxResults: 3, presets, defaultPreset: '-n --no-interactive' })
    expect(loadConfig()).toMatchObject({ maxResults: 3, presets, defaultPreset: '-n --no-interactive' })
  })

  it('should refuse a preset that has -R or --relative, naming it, and say to remove it', () => {
    for (const word of ['-R', '--relative']) {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { docs: `-f docs ${word}` } })
      expect(() => {
        return loadConfig()
      }, word).toThrow(
        `The preset docs has ${word}, which is no option of a search nor the value of one. Remove it (bfind config edit): paths are relative to the current working directory, which is searched, by default.`
      )
    }
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { docs: '--no-relative' } })
    expect(() => {
      return loadConfig()
    }).toThrow('Remove it (bfind config edit): -A shows full paths, and -c searches another directory.')
  })

  it('should fail for a default preset that cannot be read, naming it', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { defaultPreset: '-R' })
    expect(() => {
      return loadConfig()
    }).toThrow('The defaultPreset has -R, which is no option of a search nor the value of one.')
  })

  it('should fail for a preset that cannot be read, naming it', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { docs: '-f docs', broken: '--nosuch' } })
    expect(() => {
      return loadConfig()
    }).toThrow('The preset broken has --nosuch, which is no option of a search nor the value of one.')
  })
})
