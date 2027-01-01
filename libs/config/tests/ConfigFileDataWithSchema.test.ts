import { ConfigFileData } from '../src/ConfigFileData'
import { ConfigFileDataWithSchema } from '../src/ConfigFileDataWithSchema'
import { afterEach } from 'vitest'
import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import upath from 'upath'

describe(ConfigFileDataWithSchema.name, () => {
  const testDir = getTempDataPath('ConfigFileDataWithSchema')
  const filepath = upath.join(testDir, 'test-config.json')
  const schemaPath = upath.join(testDir, 'test-config.schema.json')
  const schema = { type: 'object', properties: { name: { type: 'string' } }, additionalProperties: false }
  const create = <T>() => {
    return new ConfigFileDataWithSchema<T>(new ConfigFileData<T>(filepath), schema)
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
    await fs.remove(testDir)
  })

  it('examples', () => {
    expect(() => {
      const data = create<{ name: string }>()

      const text = data.write({ name: 'x' })
      assert.strictEqual(text, '{\n  "$schema": "./test-config.schema.json",\n  "name": "x"\n}\n', 'named')
      assert.deepStrictEqual(data.parse(text), { name: 'x' }, 'without $schema')
      assert.strictEqual(data.schemaFilepath, schemaPath, 'beside the file')
    }).not.toThrow()
  })

  describe(ConfigFileDataWithSchema.prototype.read.name, () => {
    it('should give the text of the file, and save the schema beside it', () => {
      fs.writeFileSync(filepath, '{ broken')
      expect(create().read()).toBe('{ broken')
      expect(fs.readFileSync(schemaPath, 'utf8')).toBe(textWithSchema)
    })

    it('should save the schema anew only when it differs', () => {
      const data = create()
      data.read()
      fs.writeFileSync(schemaPath, '{}')
      data.read()
      expect(fs.readFileSync(schemaPath, 'utf8')).toBe(textWithSchema)
      const time = new Date(2000, 0, 1)
      fs.utimesSync(schemaPath, time, time)
      data.read()
      expect(fs.statSync(schemaPath).mtime).toEqual(time)
    })
  })

  describe(ConfigFileDataWithSchema.prototype.parse.name, () => {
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

  describe(ConfigFileDataWithSchema.prototype.write.name, () => {
    it('should save the schema when the file was not read, and only once', () => {
      const data = create<{ name: string }>()
      data.write({ name: 'x' })
      fs.removeSync(schemaPath)
      data.write({ name: 'y' })
      expect(fs.existsSync(schemaPath)).toBe(false)
    })

    it.each([[[1]], [1], [null]])('should write %j, which cannot name a schema, as it is', (content) => {
      create<unknown>().write(content)
      expect(fs.readJsonSync(filepath)).toEqual(content)
    })
  })
})
