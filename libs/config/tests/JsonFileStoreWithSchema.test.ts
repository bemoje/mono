import { JsonFileStore } from '../src/JsonFileStore'
import { JsonFileStoreWithSchema } from '../src/JsonFileStoreWithSchema'
import { afterEach } from 'vitest'
import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(JsonFileStoreWithSchema.name, () => {
  const testDir = getTempDataPath('JsonFileStoreWithSchema')
  const filepath = upath.join(testDir, 'test-config.json')
  const schemaPath = upath.join(testDir, 'test-config.schema.json')
  const schema = { type: 'object', properties: { name: { type: 'string' } }, additionalProperties: false }
  const create = <T>() => {
    return new JsonFileStoreWithSchema<T>(new JsonFileStore<T>(filepath), schema)
  }

  const textWithSchema = `{
  "type": "object",
  "properties": {
    "$schema": {
      "type": "string",
      "description": "The JSON Schema of this file."
    },
    "name": {
      "type": "string"
    }
  },
  "additionalProperties": false
}
`

  beforeEach(async () => {
    await fs.ensureDir(testDir)
  })

  afterEach(async () => {
    await removeWhenFree(testDir)
  })

  it('examples', () => {
    expect(() => {
      const store = create<{ name: string }>()

      const text = store.write({ name: 'x' })
      assert.strictEqual(text, '{\n  "$schema": "./test-config.schema.json",\n  "name": "x"\n}\n', 'named')
      assert.deepStrictEqual(store.parse(text), { name: 'x' }, 'without $schema')
      assert.strictEqual(store.schemaFilepath, schemaPath, 'beside the file')
    }).not.toThrow()
  })

  describe(JsonFileStoreWithSchema.prototype.read.name, () => {
    it('should give the text of the file, and save the schema beside it', () => {
      fs.writeFileSync(filepath, '{ broken')
      expect(create().read()).toBe('{ broken')
      expect(fs.readFileSync(schemaPath, 'utf8')).toBe(textWithSchema)
    })

    it('should give nothing without a file, and save no schema', () => {
      expect(create().read()).toBeUndefined()
      expect(fs.existsSync(schemaPath)).toBe(false)
    })

    it('should save the schema anew only when it differs', () => {
      fs.writeFileSync(filepath, '{}')
      const store = create()
      store.read()
      fs.writeFileSync(schemaPath, '{}')
      store.read()
      expect(fs.readFileSync(schemaPath, 'utf8')).toBe(textWithSchema)
      const time = new Date(2000, 0, 1)
      fs.utimesSync(schemaPath, time, time)
      store.read()
      expect(fs.statSync(schemaPath).mtime).toEqual(time)
    })
  })

  describe(JsonFileStoreWithSchema.prototype.parse.name, () => {
    it.each([
      ['{"$schema":"./elsewhere.json","name":"y"}', { name: 'y' }],
      ['{"name":"x"}', { name: 'x' }],
      ['1', 1],
      ['null', null],
    ])('should give what %j says, without $schema', (text, content) => {
      expect(create().parse(text)).toEqual(content)
    })

    it('should save nothing', () => {
      create().parse('{}')
      expect(fs.existsSync(schemaPath)).toBe(false)
    })
  })

  describe(JsonFileStoreWithSchema.prototype.write.name, () => {
    it('should save the schema when the file was not read, and only once', () => {
      const store = create<{ name: string }>()
      store.write({ name: 'x' })
      fs.removeSync(schemaPath)
      store.write({ name: 'y' })
      expect(fs.existsSync(schemaPath)).toBe(false)
    })

    it.each([[[1]], [1], [null]])('should write %j, which cannot name a schema, as it is', (content) => {
      create<unknown>().write(content)
      expect(fs.readJsonSync(filepath)).toEqual(content)
    })
  })
})
