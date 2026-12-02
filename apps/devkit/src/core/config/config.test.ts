import { ConfigSchema } from './config'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getConfigFile } from './config'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'

describe('config', () => {
  it('should export ConfigSchema as a TypeBox schema', () => {
    expect(ConfigSchema).toBeDefined()
    expect(ConfigSchema.type).toBe('object')
    expect(ConfigSchema.properties).toHaveProperty('templates')
  })

  describe(getConfigFile.name, () => {
    it('should give the config file in the repo root', () => {
      expect(getConfigFile().filepath).toBe(upath.join(getRepoRootDirpath(), 'devkit.config.json'))
      expect(getConfigFile()).toHaveProperty('load')
    })

    it('should give the same config file each time', () => {
      expect(getConfigFile()).toBe(getConfigFile())
    })
  })
})
