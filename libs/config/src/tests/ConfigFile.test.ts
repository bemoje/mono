import { ConfigFile } from '../ConfigFile'
import { ConfigHistory } from '../ConfigHistory'
import type { Static } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { afterEach } from 'vitest'
import assert from 'assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

describe(ConfigFile.name, () => {
  const testDir = getTempDataPath('ConfigFile')
  const testConfigPath = upath.join(testDir, 'test-config.json')
  const testConfigPath2 = upath.join(testDir, 'test-config2.json')

  const appConfigSchema = Type.Object({
    appName: Type.String({ default: 'My App' }),
    version: Type.String({ default: '1.0.0' }),
    port: Type.Number({ default: 3000, minimum: 1, maximum: 65535 }),
    features: Type.Object(
      {
        auth: Type.Boolean({ default: true }),
        logging: Type.Boolean({ default: true }),
        debug: Type.Boolean({ default: false }),
      },
      { default: {} }
    ),
    database: Type.Optional(Type.Object({ host: Type.String(), port: Type.Number(), name: Type.String() })),
  })

  type AppConfig = Static<typeof appConfigSchema>

  beforeEach(async () => {
    await fs.ensureDir(testDir)
    // Clear singleton instances between tests
    ;(ConfigFile as any).instances.clear()
  })

  afterEach(async () => {
    await fs.remove(testDir)
    ;(ConfigFile as any).instances.clear()
  })

  it('examples', () => {
    expect(() => {
      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      // Load config with defaults
      const config = configFile.load()

      assert.strictEqual(config.appName, 'My App', 'default app name should be applied')
      assert.strictEqual(config.port, 3000, 'default port should be applied')
      assert.strictEqual(config.features.auth, true, 'default auth feature should be applied')

      // Update config
      const updatedConfig = configFile.update((current) => {
        return { ...current, appName: 'Updated App', port: 8080 }
      })

      assert.strictEqual(updatedConfig.appName, 'Updated App', 'app name should be updated')
      assert.strictEqual(updatedConfig.port, 8080, 'port should be updated')
      assert.strictEqual(updatedConfig.features.auth, true, 'existing features should be preserved')

      assert.strictEqual(configFile.filepath, testConfigPath, 'filepath should be accessible')
      assert.strictEqual(configFile.schema, appConfigSchema, 'schema should be accessible')
    }).not.toThrow()
  })

  describe('constructor', () => {
    it('should create new instance with schema and filepath', () => {
      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      expect(configFile.schema).toBe(appConfigSchema)
      expect(configFile.filepath).toBe(testConfigPath)
    })

    it('should return existing instance for same filepath (singleton)', () => {
      const configFile1 = new ConfigFile(appConfigSchema, testConfigPath)
      const configFile2 = new ConfigFile(appConfigSchema, testConfigPath)

      expect(configFile1).toBe(configFile2)
    })

    it('should create separate instances for different filepaths', () => {
      const configFile1 = new ConfigFile(appConfigSchema, testConfigPath)
      const configFile2 = new ConfigFile(appConfigSchema, testConfigPath2)

      expect(configFile1).not.toBe(configFile2)
      expect(configFile1.filepath).toBe(testConfigPath)
      expect(configFile2.filepath).toBe(testConfigPath2)
    })

    it('should maintain singleton state across different schema types', () => {
      const simpleSchema = Type.Object({ name: Type.String() })

      const configFile1 = new ConfigFile(appConfigSchema, testConfigPath)
      const configFile2 = new ConfigFile(simpleSchema, testConfigPath)

      // Should return the same instance regardless of schema type
      expect(configFile1).toBe(configFile2)
    })
  })

  describe(ConfigFile.prototype.load.name, () => {
    it('should load config with all defaults when file does not exist', () => {
      const configFile = new ConfigFile(appConfigSchema, testConfigPath)
      const config = configFile.load()

      expect(config).toEqual({
        appName: 'My App',
        version: '1.0.0',
        port: 3000,
        features: { auth: true, logging: true, debug: false },
      })

      // Should also save the defaults to file
      expect(fs.existsSync(testConfigPath)).toBe(true)
      expect(fs.readJsonSync(testConfigPath)).toEqual({ $schema: './test-config.schema.json', ...config })
    })

    it('should load existing config and merge with defaults', () => {
      const existingConfig = {
        appName: 'Existing App',
        port: 8080,
        // features missing, should get defaults
      }
      fs.outputJsonSync(testConfigPath, existingConfig)

      const configFile = new ConfigFile(appConfigSchema, testConfigPath)
      const config = configFile.load()

      expect(config).toEqual({
        appName: 'Existing App',
        version: '1.0.0', // default
        port: 8080,
        features: { auth: true, logging: true, debug: false },
      })

      // Should save merged config back to file
      expect(fs.readJsonSync(testConfigPath)).toEqual({ $schema: './test-config.schema.json', ...config })
    })

    it('should preserve optional fields when present', () => {
      const existingConfig = {
        appName: 'Test App',
        version: '2.0.0',
        port: 4000,
        features: { auth: false, logging: true, debug: true },
        database: { host: 'localhost', port: 5432, name: 'testdb' },
      }
      fs.outputJsonSync(testConfigPath, existingConfig)

      const configFile = new ConfigFile(appConfigSchema, testConfigPath)
      const config = configFile.load()

      expect(config).toEqual(existingConfig)
    })

    it('should handle multiple loads returning same data', () => {
      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      const config1 = configFile.load()
      const config2 = configFile.load()

      expect(config1).toEqual(config2)
    })

    it('should throw for a file that is not valid JSON, and leave it as it is', () => {
      fs.writeFileSync(testConfigPath, 'invalid json')

      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      expect(() => configFile.load()).toThrow(testConfigPath)
      expect(fs.readFileSync(testConfigPath, 'utf8')).toBe('invalid json')
    })
  })

  describe(ConfigFile.prototype.update.name, () => {
    it('should update config and apply defaults', () => {
      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      const updatedConfig = configFile.update((current) => {
        return { ...current, appName: 'Updated App', port: 9000 }
      })

      expect(updatedConfig).toEqual({
        appName: 'Updated App',
        version: '1.0.0',
        port: 9000,
        features: { auth: true, logging: true, debug: false },
      })

      // Should save updated config to file
      expect(fs.readJsonSync(testConfigPath)).toEqual({ $schema: './test-config.schema.json', ...updatedConfig })
    })

    it('should update based on existing config', () => {
      const initialConfig = {
        appName: 'Initial App',
        version: '1.5.0',
        port: 5000,
        features: { auth: false, logging: true, debug: true },
      }
      fs.outputJsonSync(testConfigPath, initialConfig)

      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      const updatedConfig = configFile.update((current) => {
        return {
          ...current,
          appName: 'Modified App',
          features: { ...current.features, debug: false },
        }
      })

      expect(updatedConfig).toEqual({
        appName: 'Modified App',
        version: '1.5.0',
        port: 5000,
        features: { auth: false, logging: true, debug: false },
      })
    })

    it('should add optional fields', () => {
      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      const updatedConfig = configFile.update((current) => {
        return {
          ...current,
          database: { host: 'localhost', port: 5432, name: 'mydb' },
        }
      })

      expect(updatedConfig.database).toEqual({ host: 'localhost', port: 5432, name: 'mydb' })

      expect(fs.readJsonSync(testConfigPath)).toEqual({ $schema: './test-config.schema.json', ...updatedConfig })
    })

    it('should validate updated config', () => {
      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      expect(() => {
        configFile.update((current) => {
          return {
            ...current,
            port: -1, // invalid port
          }
        })
      }).toThrow('Invalid config.')
    })

    it('should handle multiple updates', () => {
      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      const firstUpdate = configFile.update((current) => {
        return { ...current, appName: 'First Update' }
      })

      const secondUpdate = configFile.update((current) => {
        return { ...current, appName: 'Second Update', port: 7000 }
      })

      expect(firstUpdate.appName).toBe('First Update')
      expect(secondUpdate.appName).toBe('Second Update')
      expect(secondUpdate.port).toBe(7000)

      // File should contain the latest update
      const fileContent = fs.readJsonSync(testConfigPath)
      expect(fileContent.appName).toBe('Second Update')
      expect(fileContent.port).toBe(7000)
    })

    it('should remove optional fields when set to undefined', () => {
      const initialConfig = {
        appName: 'Test App',
        version: '1.0.0',
        port: 3000,
        features: { auth: true, logging: true, debug: false },
        database: { host: 'localhost', port: 5432, name: 'testdb' },
      }
      fs.outputJsonSync(testConfigPath, initialConfig)

      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      const updatedConfig = configFile.update((current) => {
        const { database, ...rest } = current
        return rest
      })

      expect(updatedConfig.database).toBeUndefined()
      expect(fs.readJsonSync(testConfigPath).database).toBeUndefined()
    })
  })

  describe(ConfigFile.prototype.reset.name, () => {
    it('should save and return the defaults in place of the config', () => {
      fs.outputJsonSync(testConfigPath, { appName: 'Existing App', port: 8080 })
      const configFile = new ConfigFile(appConfigSchema, testConfigPath)

      const config = configFile.reset()

      expect(config).toEqual({
        appName: 'My App',
        version: '1.0.0',
        port: 3000,
        features: { auth: true, logging: true, debug: false },
      })
      expect(fs.readJsonSync(testConfigPath)).toEqual({ $schema: './test-config.schema.json', ...config })
    })
  })

  describe('history', () => {
    const historyDir = upath.join(testDir, 'history')
    const create = (max?: number) => {
      return new ConfigFile(appConfigSchema, testConfigPath, { history: new ConfigHistory(historyDir, max) })
    }
    const copies = (configFile: ConfigFile<typeof appConfigSchema>) => {
      return configFile.history!.filepaths().map((filepath) => fs.readJsonSync(filepath).appName)
    }

    it('should keep a copy of each config it loads or saves, when it differs from the newest one', () => {
      const configFile = create()
      configFile.load()
      configFile.load()
      configFile.update((config) => ({ ...config, appName: 'B' }))
      fs.writeJsonSync(testConfigPath, { appName: 'C' })
      configFile.load()
      expect(copies(configFile)).toEqual(['C', 'B', 'My App'])
    })

    it('should keep no copy of a file that is not valid JSON', () => {
      const configFile = create()
      fs.outputFileSync(testConfigPath, '{')
      expect(() => configFile.load()).toThrow()
      expect(configFile.history!.filepaths()).toEqual([])
    })

    it('should keep the config that reset replaces, even one that is not valid JSON', () => {
      const configFile = create()
      fs.outputFileSync(testConfigPath, '{')
      configFile.reset()
      const [defaults, broken] = configFile.history!.filepaths()
      expect(fs.readFileSync(broken, 'utf8')).toBe('{')
      expect(fs.readJsonSync(defaults).appName).toBe('My App')
    })

    it('should restore a copy, and keep the config it replaces', () => {
      const configFile = create()
      configFile.update((config) => ({ ...config, appName: 'A' }))
      const [copyOfA] = configFile.history!.filepaths()
      configFile.update((config) => ({ ...config, appName: 'B' }))
      expect(configFile.restore(copyOfA).appName).toBe('A')
      expect(configFile.load().appName).toBe('A')
      expect(copies(configFile)).toEqual(['A', 'B', 'A', 'My App'])
    })

    it('should not restore a file that is not a valid config, and leave the config as it is', () => {
      const configFile = create()
      configFile.update((config) => ({ ...config, appName: 'A' }))
      const invalid = upath.join(testDir, 'invalid.json')
      fs.writeJsonSync(invalid, { port: 0 })
      expect(() => configFile.restore(invalid)).toThrow()
      expect(configFile.load().appName).toBe('A')
    })

    it('should keep no copy of a file that does not exist, and order the copies by when they were taken', () => {
      const history = new ConfigHistory(historyDir)
      expect(history.add(upath.join(testDir, 'none.json'))).toBeUndefined()
      const file = upath.join(testDir, 'file.json')
      for (const [content, at] of [
        ['1', '2026-01-01T10:00:00'],
        ['2', '2026-01-01T10:00:01'],
        ['3', '2026-01-01T09:59:59'],
        ['4', '2026-01-01T10:00:01'],
      ]) {
        vi.useFakeTimers({ now: new Date(at), toFake: ['Date'] })
        fs.outputFileSync(file, content)
        history.add(file)
        vi.useRealTimers()
      }
      expect(history.filepaths().map((filepath) => fs.readFileSync(filepath, 'utf8'))).toEqual([
        '4',
        '2',
        '1',
        '3',
      ])
    })

    it('should keep only the newest max copies', () => {
      const configFile = create(2)
      for (const appName of ['A', 'B', 'C']) {
        configFile.update((config) => ({ ...config, appName }))
      }
      expect(copies(configFile)).toEqual(['C', 'B'])
    })
  })

  describe('schema', () => {
    const strictSchema = Type.Object({ name: Type.String({ default: 'x' }) }, { additionalProperties: false })

    it('should save the schema beside the config, which names it by $schema, and load the config without it', () => {
      const configFile = new ConfigFile(strictSchema, testConfigPath)
      expect(configFile.schemaFilepath).toBe(upath.join(testDir, 'test-config.schema.json'))
      expect(configFile.load()).toEqual({ name: 'x' })
      expect(fs.readFileSync(testConfigPath, 'utf8').split('\n')[1]).toBe(
        '  "$schema": "./test-config.schema.json",'
      )
      const saved = fs.readJsonSync(configFile.schemaFilepath)
      expect(saved.additionalProperties).toBe(false)
      expect(Object.keys(saved.properties)).toEqual(['$schema', 'name'])
      expect(configFile.load()).toEqual({ name: 'x' })
    })

    it('should save the schema anew only when it differs', () => {
      const configFile = new ConfigFile(strictSchema, testConfigPath)
      configFile.load()
      fs.writeFileSync(configFile.schemaFilepath, '{}')
      configFile.load()
      expect(fs.readJsonSync(configFile.schemaFilepath).properties.name.default).toBe('x')
      const time = new Date(2000, 0, 1)
      fs.utimesSync(configFile.schemaFilepath, time, time)
      configFile.load()
      expect(fs.statSync(configFile.schemaFilepath).mtime).toEqual(time)
    })

    it('should save the schema also when the config is not valid', () => {
      const configFile = new ConfigFile(strictSchema, testConfigPath)
      fs.writeJsonSync(testConfigPath, { name: 1 })
      expect(() => configFile.load()).toThrow()
      expect(fs.readJsonSync(configFile.schemaFilepath).properties.name.default).toBe('x')
    })

    it('should restore a copy with $schema', () => {
      const configFile = new ConfigFile(strictSchema, testConfigPath)
      const copy = upath.join(testDir, 'copy.json')
      fs.writeJsonSync(copy, { $schema: './elsewhere.json', name: 'y' })
      expect(configFile.restore(copy)).toEqual({ name: 'y' })
    })
  })

  describe('singleton behavior', () => {
    it('should maintain singleton instances across operations', () => {
      const configFile1 = new ConfigFile(appConfigSchema, testConfigPath)
      configFile1.update((current) => {
        return { ...current, appName: 'Singleton Test' }
      })

      const configFile2 = new ConfigFile(appConfigSchema, testConfigPath)
      const config = configFile2.load()

      expect(config.appName).toBe('Singleton Test')
      expect(configFile1).toBe(configFile2)
    })

    it('should track instances correctly', () => {
      const instances = (ConfigFile as any).instances

      expect(instances.size).toBe(0)

      new ConfigFile(appConfigSchema, testConfigPath)
      expect(instances.size).toBe(1)

      new ConfigFile(appConfigSchema, testConfigPath2)
      expect(instances.size).toBe(2)

      // Same path should not increase count
      new ConfigFile(appConfigSchema, testConfigPath)
      expect(instances.size).toBe(2)
    })
  })
})
