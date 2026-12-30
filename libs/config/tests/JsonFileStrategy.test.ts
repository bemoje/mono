import { JsonFileStrategy } from '../src/JsonFileStrategy'
import { afterEach } from 'vitest'
import assert from 'assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import upath from 'upath'

describe(JsonFileStrategy.name, () => {
  const testDir = getTempDataPath('JsonFileStrategy')
  const testFilePath = upath.join(testDir, 'test-config.json')

  beforeEach(async () => {
    await fs.ensureDir(testDir)
  })

  afterEach(async () => {
    await fs.remove(testDir)
  })

  it('examples', () => {
    expect(() => {
      const strategy = new JsonFileStrategy<{ name: string; age: number }>(testFilePath)

      // Save config
      const config = { name: 'John', age: 30 }
      strategy.save(config)

      // Load config
      const loaded = strategy.load()

      assert.deepStrictEqual(loaded, config, 'loaded config should match saved config')
      assert.strictEqual(strategy.filepath, testFilePath, 'filepath should be set')
    }).not.toThrow()
  })

  describe('constructor', () => {
    it('should set filepath property', () => {
      const strategy = new JsonFileStrategy(testFilePath)
      expect(strategy.filepath).toBe(testFilePath)
    })
  })

  describe(JsonFileStrategy.prototype.load.name, () => {
    it('should return undefined when file does not exist', () => {
      const strategy = new JsonFileStrategy(testFilePath)
      const result = strategy.load()
      expect(result).toBeUndefined()
    })

    it('should load valid JSON from existing file', () => {
      const testData = { name: 'Test', value: 42, nested: { prop: true } }
      fs.outputJsonSync(testFilePath, testData)

      const strategy = new JsonFileStrategy<typeof testData>(testFilePath)
      const result = strategy.load()

      expect(result).toEqual(testData)
    })

    it('should handle empty object', () => {
      fs.outputJsonSync(testFilePath, {})

      const strategy = new JsonFileStrategy<object>(testFilePath)
      const result = strategy.load()

      expect(result).toEqual({})
    })

    it('should handle arrays', () => {
      const testData = [1, 2, 3, { name: 'item' }]
      fs.outputJsonSync(testFilePath, testData)

      const strategy = new JsonFileStrategy<typeof testData>(testFilePath)
      const result = strategy.load()

      expect(result).toEqual(testData)
    })

    it('should throw for invalid JSON, naming the file', () => {
      fs.writeFileSync(testFilePath, 'invalid json content')

      const strategy = new JsonFileStrategy(testFilePath)
      expect(() => {
        return strategy.load()
      }).toThrow(testFilePath)
    })
  })

  describe(JsonFileStrategy.prototype.save.name, () => {
    it('should save object to JSON file with proper formatting', () => {
      const testData = { name: 'Test', value: 42 }
      const strategy = new JsonFileStrategy<typeof testData>(testFilePath)

      strategy.save(testData)

      expect(fs.existsSync(testFilePath)).toBe(true)
      const content = fs.readFileSync(testFilePath, 'utf8')
      expect(content).toContain('{\n  "name": "Test",\n  "value": 42\n}')
    })

    it('should create directory if it does not exist', () => {
      const deepPath = upath.join(testDir, 'deep', 'nested', 'path', 'config.json')
      const strategy = new JsonFileStrategy(deepPath)

      strategy.save({ test: true })

      expect(fs.existsSync(deepPath)).toBe(true)
      expect(fs.readJsonSync(deepPath)).toEqual({ test: true })
    })

    it('should overwrite existing file', () => {
      const strategy = new JsonFileStrategy<{ count: number }>(testFilePath)

      strategy.save({ count: 1 })
      expect(fs.readJsonSync(testFilePath)).toEqual({ count: 1 })

      strategy.save({ count: 2 })
      expect(fs.readJsonSync(testFilePath)).toEqual({ count: 2 })
    })

    it('should handle complex nested objects', () => {
      const complexData = {
        user: { profile: { name: 'John', settings: { theme: 'dark', notifications: true } } },
        permissions: ['read', 'write'],
        metadata: null,
      }

      const strategy = new JsonFileStrategy<typeof complexData>(testFilePath)
      strategy.save(complexData)

      const loaded = strategy.load()
      expect(loaded).toEqual(complexData)
    })

    it('should handle arrays', () => {
      const arrayData = [
        { id: 1, name: 'First' },
        { id: 2, name: 'Second' },
      ]

      const strategy = new JsonFileStrategy<typeof arrayData>(testFilePath)
      strategy.save(arrayData)

      const loaded = strategy.load()
      expect(loaded).toEqual(arrayData)
    })
  })

  describe('reads', () => {
    it('should not write data that the file had when it was loaded, however it is formatted', () => {
      const strategy = new JsonFileStrategy<{ a: number }>(testFilePath)
      fs.writeFileSync(testFilePath, '{"a":1}')
      strategy.load()
      strategy.save({ a: 1 })
      expect(fs.readFileSync(testFilePath, 'utf8')).toBe('{"a":1}')
      expect(strategy.text).toBe('{"a":1}')
      strategy.save({ a: 2 })
      expect(fs.readFileSync(testFilePath, 'utf8')).toBe('{\n  "a": 2\n}\n')
      expect(strategy.text).toBe('{\n  "a": 2\n}\n')
    })

    it('should write the data again when the file is gone since it was loaded', () => {
      const strategy = new JsonFileStrategy<{ a: number }>(testFilePath)
      strategy.save({ a: 1 })
      fs.removeSync(testFilePath)
      expect(strategy.load()).toBeUndefined()
      expect(strategy.text).toBeUndefined()
      strategy.save({ a: 1 })
      expect(fs.readJsonSync(testFilePath)).toEqual({ a: 1 })
    })

    it('should load a file that starts with a byte order mark', () => {
      fs.writeFileSync(testFilePath, '\uFEFF{"a":1}')
      expect(new JsonFileStrategy(testFilePath).load()).toEqual({ a: 1 })
    })
  })

  describe('schema', () => {
    const schema = { type: 'object', properties: { name: { type: 'string' } }, additionalProperties: false }
    const schemaPath = upath.join(testDir, 'test-config.schema.json')

    it('should save the schema beside the file, which names it by $schema, and load the data without it', () => {
      const strategy = new JsonFileStrategy<{ name: string }>(testFilePath, schema)
      expect(strategy.schemaFilepath).toBe(schemaPath)
      strategy.save({ name: 'x' })
      expect(fs.readFileSync(testFilePath, 'utf8').split('\n')[1]).toBe(
        '  "$schema": "./test-config.schema.json",'
      )
      expect(fs.readJsonSync(schemaPath)).toEqual({
        ...schema,
        properties: {
          $schema: { type: 'string', description: 'The JSON Schema of this file.' },
          ...schema.properties,
        },
      })
      expect(strategy.load()).toEqual({ name: 'x' })
    })

    it('should save the schema when the file is loaded, and anew only when it differs', () => {
      const strategy = new JsonFileStrategy(testFilePath, schema)
      expect(strategy.load()).toBeUndefined()
      fs.writeFileSync(schemaPath, '{}')
      strategy.load()
      expect(fs.readJsonSync(schemaPath).additionalProperties).toBe(false)
      const time = new Date(2000, 0, 1)
      fs.utimesSync(schemaPath, time, time)
      strategy.load()
      expect(fs.statSync(schemaPath).mtime).toEqual(time)
    })

    it('should load data that has no $schema as it is', () => {
      const strategy = new JsonFileStrategy<unknown>(testFilePath, schema)
      for (const data of [{ name: 'x' }, 1, null]) {
        fs.writeJsonSync(testFilePath, data)
        expect(strategy.load()).toEqual(data)
      }
    })

    it('should load another file of the kind, without its $schema', () => {
      const strategy = new JsonFileStrategy(testFilePath, schema)
      const other = upath.join(testDir, 'other.json')
      fs.writeJsonSync(other, { $schema: './elsewhere.json', name: 'y' })
      expect(strategy.load(other)).toEqual({ name: 'y' })
      expect(strategy.load(upath.join(testDir, 'missing.json'))).toBeUndefined()
    })

    it('should save no schema and keep $schema as data when it has none', () => {
      const strategy = new JsonFileStrategy(testFilePath)
      strategy.save({ $schema: './mine.json' })
      expect(strategy.load()).toEqual({ $schema: './mine.json' })
      expect(fs.existsSync(schemaPath)).toBe(false)
    })
  })
})
