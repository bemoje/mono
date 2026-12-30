import { CONFIG_HISTORY_DIRPATH } from '../src/constants'
import { CONFIG_HISTORY_MAX } from '../src/constants'
import { configFile } from '../src/config'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  await (await import('./helpers/useTempAppData')).useTempAppData()
})

describe('configFile', () => {
  it('should have no repoGlobs and code as ideLaunchCommand by default', () => {
    expect(configFile.load()).toEqual({ repoGlobs: [], ideLaunchCommand: 'code' })
  })

  it('should keep a history', () => {
    configFile.load()
    expect(configFile.history).toMatchObject({ dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX })
    expect(fs.readdirSync(CONFIG_HISTORY_DIRPATH)).toHaveLength(1)
  })
})
