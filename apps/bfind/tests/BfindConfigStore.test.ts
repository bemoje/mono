import { BfindConfigStore } from '../src/BfindConfigStore'
import { JsonFileStore } from '@bemoje/config/JsonFileStore'
import { afterAll } from 'vitest'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from './helpers/makeTempDir'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const HINT = String.raw`A backslash in a JSON string is written twice (\\). Or save the preset with: bfind presets set <name> <words...>`

describe(BfindConfigStore.name, () => {
  const root = makeTempDir('BfindConfigStore')
  afterAll(() => {
    return removeWhenFree(root)
  })

  const filepath = `${root}/config.json`
  const create = () => {
    return new BfindConfigStore(new JsonFileStore<object>(filepath))
  }

  it('examples', () => {
    expect(() => {
      const store = create()

      assert.deepStrictEqual(store.parse('{"maxResults":1}'), { maxResults: 1 }, 'as the store it wraps')
    }).not.toThrow()
  })

  describe(BfindConfigStore.prototype.read.name, () => {
    it('should give the text as it is kept', () => {
      const text = '{"defaultActions":[]}'
      fs.writeFileSync(filepath, text)
      expect(create().read()).toBe(text)
    })
  })

  describe(BfindConfigStore.prototype.parse.name, () => {
    it.each([
      ['[1]', [1]],
      ['1', 1],
      ['null', null],
    ])('should give %j as it is', (text, content) => {
      expect(create().parse(text)).toEqual(content)
    })

    it('should say where a file is no JSON, and how a backslash is written', () => {
      fs.writeFileSync(filepath, '{\n  "name": "a\\sb"\n}')
      const store = create()
      const text = store.read()!
      expect(() => {
        return store.parse(text)
      }).toThrow(
        expect.objectContaining({
          message: `${filepath} is not JSON at line 2, column 14: Bad escaped character\n${HINT}`,
          cause: expect.any(SyntaxError),
        })
      )
    })
  })

  describe(BfindConfigStore.prototype.write.name, () => {
    it('should keep the content, and return the text kept', () => {
      const text = create().write({ a: 1 })
      expect(text).toBe('{\n  "a": 1\n}\n')
      expect(fs.readFileSync(filepath, 'utf8')).toBe(text)
    })
  })
})
