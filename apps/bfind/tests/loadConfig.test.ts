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
    const presets = { docs: '-f docs', regex: `-t '/a b/i' -R -c` }
    fs.outputJsonSync(CONFIG_FILEPATH, { maxResults: 3, presets })
    expect(loadConfig()).toMatchObject({ maxResults: 3, presets })
  })

  it('should fail for a preset that cannot be read, naming it', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { docs: '-f docs', broken: '--nosuch' } })
    expect(() => {
      return loadConfig()
    }).toThrow('The preset broken has --nosuch, which is no option of a search nor the value of one.')
  })
})
