import { JsonFileStore } from '../src/JsonFileStore'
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

describe(JsonFileStore.name, () => {
  const testDir = getTempDataPath('JsonFileStore')
  const filepath = upath.join(testDir, 'test-config.json')

  beforeEach(async () => {
    await fs.ensureDir(testDir)
  })

  afterEach(async () => {
    await removeWhenFree(testDir)
  })

  const textOnDisk = () => {
    return fs.readFileSync(filepath, 'utf8')
  }

  it('examples', () => {
    expect(() => {
      const store = new JsonFileStore<{ name: string }>(filepath)

      assert.strictEqual(store.read(), undefined, 'no file')
      const text = store.write({ name: 'John' })
      assert.strictEqual(text, '{\n  "name": "John"\n}\n', 'the text kept')
      assert.deepStrictEqual(store.parse(store.read()!), { name: 'John' }, 'what it says')
    }).not.toThrow()
  })

  describe(JsonFileStore.prototype.read.name, () => {
    it('should give the text of the file as it is, also one that is no JSON', () => {
      fs.writeFileSync(filepath, '\uFEFF{ broken')
      expect(new JsonFileStore(filepath).read()).toBe('\uFEFF{ broken')
    })

    it('should give nothing without a file', () => {
      expect(new JsonFileStore(filepath).read()).toBeUndefined()
    })
  })

  describe(JsonFileStore.prototype.parse.name, () => {
    const errorOf = (text: string): Error => {
      fs.writeFileSync(filepath, text)
      const store = new JsonFileStore(filepath)
      try {
        store.parse(store.read()!)
      } catch (error) {
        return error as Error
      }
      throw new Error(`It parsed: ${text}`)
    }

    it.each([
      ['{"a":1}', { a: 1 }],
      ['[1,{"b":null}]', [1, { b: null }]],
      ['\uFEFF{"a":1}', { a: 1 }],
    ])('should give what %j says', (text, content) => {
      expect(new JsonFileStore(filepath).parse(text)).toEqual(content)
    })

    it.each([
      ['{\n  "name": "a\\sb"\n}', 'line 2, column 14: Bad escaped character'],
      // A byte order mark is no column
      ['\uFEFF{"name" 1}', 'line 1, column 9: '],
      // Where the parser says none
      ['{\n  "name": x\n}', "line 2, column 11: Unexpected token 'x'"],
      ['{\n  "name":', 'line 2, column 10: Unexpected end of JSON input'],
      // The message quotes the text
      ['at position 5', "line 1, column 1: Unexpected token 'a'"],
    ])('should name the file and say where %j is no JSON', (text, place) => {
      const error = errorOf(text)
      expect(error.message).toContain(`${filepath} is no JSON at ${place}`)
      expect(error.cause).toBeInstanceOf(SyntaxError)
    })

    it('should name no file for a text that is not that of the file', () => {
      expect(() => {
        return new JsonFileStore(filepath).parse('{')
      }).toThrow(/^The text is no JSON at line 1, column 2: /)
    })
  })

  describe(JsonFileStore.prototype.write.name, () => {
    it('should write JSON of two spaces with a newline at the end, and return it', () => {
      const text = new JsonFileStore(filepath).write({ name: 'Test', value: [1] })
      expect(text).toBe('{\n  "name": "Test",\n  "value": [\n    1\n  ]\n}\n')
      expect(textOnDisk()).toBe(text)
    })

    it('should create the directory of the file', () => {
      const deep = upath.join(testDir, 'deep', 'nested', 'config.json')
      new JsonFileStore(deep).write({ test: true })
      expect(fs.readJsonSync(deep)).toEqual({ test: true })
    })

    it.each(['{"a":1}', '\uFEFF{ "a": 1 }\r\n'])(
      'should keep %j, which was read and has the content, however it is formatted',
      (text) => {
        fs.writeFileSync(filepath, text)
        const store = new JsonFileStore<{ a: number }>(filepath)
        store.read()
        expect(store.write({ a: 1 })).toBe(text)
        expect(textOnDisk()).toBe(text)
        expect(store.write({ a: 2 })).toBe('{\n  "a": 2\n}\n')
        expect(textOnDisk()).toBe('{\n  "a": 2\n}\n')
      }
    )

    it('should not write the content it wrote last again', () => {
      const store = new JsonFileStore<{ a: number }>(filepath)
      store.write({ a: 1 })
      fs.writeFileSync(filepath, 'changed by another')
      store.write({ a: 1 })
      expect(textOnDisk()).toBe('changed by another')
    })

    it('should write over a file that was read and is no JSON', () => {
      fs.writeFileSync(filepath, '{')
      const store = new JsonFileStore<object>(filepath)
      store.read()
      store.write({})
      expect(textOnDisk()).toBe('{}\n')
    })

    it('should write anew when the file is gone since it was read', () => {
      const store = new JsonFileStore<{ a: number }>(filepath)
      store.write({ a: 1 })
      fs.removeSync(filepath)
      store.read()
      store.write({ a: 1 })
      expect(fs.readJsonSync(filepath)).toEqual({ a: 1 })
    })
  })
})
