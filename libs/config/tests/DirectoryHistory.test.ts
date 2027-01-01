import { DirectoryHistory } from '../src/DirectoryHistory'
import { afterEach } from 'vitest'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(DirectoryHistory.name, () => {
  const testDir = getTempDataPath('DirectoryHistory')
  const dirpath = upath.join(testDir, 'history')
  const at = (time: string) => {
    return new Date(`2026-01-01T${time}`)
  }
  const textsOf = (history: DirectoryHistory) => {
    return history.entries().map((entry) => {
      return entry.read()
    })
  }

  afterEach(async () => {
    await removeWhenFree(testDir)
  })

  it('examples', () => {
    expect(() => {
      const history = new DirectoryHistory(dirpath)

      history.add('{}', new Date(2026, 11, 9, 19, 30, 2))

      const [entry] = history.entries()
      assert.strictEqual(entry.id, '2026-12-09_19-30-02.json', 'named by its time')
      assert.strictEqual(entry.read(), '{}', 'its text')
    }).not.toThrow()
  })

  describe('constructor', () => {
    it('should keep 100, as .json, unless it is told otherwise', () => {
      expect(new DirectoryHistory(dirpath)).toMatchObject({ dirpath, max: 100, extension: '.json' })
      expect(new DirectoryHistory(dirpath, { max: 2, extension: '.txt' })).toMatchObject({
        max: 2,
        extension: '.txt',
      })
    })
  })

  describe(DirectoryHistory.prototype.add.name, () => {
    it('should add no text that the newest has', () => {
      const history = new DirectoryHistory(dirpath)
      for (const [text, time] of [
        ['a', '10:00:00'],
        ['a', '10:00:01'],
        ['b', '10:00:02'],
        ['a', '10:00:03'],
      ]) {
        history.add(text, at(time))
      }
      expect(textsOf(history)).toEqual(['a', 'b', 'a'])
    })

    it("should name a second one of the same second with '_2', and on", () => {
      const history = new DirectoryHistory(dirpath)
      for (let i = 0; i < 11; i++) {
        history.add(`${i}`, at('10:00:00'))
      }
      const ids = history.entries().map((entry) => {
        return entry.id
      })
      expect(ids.slice(0, 2)).toEqual(['2026-01-01_10-00-00_11.json', '2026-01-01_10-00-00_10.json'])
      expect(ids.at(-1)).toBe('2026-01-01_10-00-00.json')
      expect(textsOf(history)[0]).toBe('10')
    })

    it('should keep only the newest max', () => {
      const history = new DirectoryHistory(dirpath, { max: 1 })
      for (const text of ['a', 'b', 'c']) {
        history.add(text, at('10:00:00'))
      }
      expect(textsOf(history)).toEqual(['c'])
      expect(fs.readdirSync(dirpath)).toEqual(['2026-01-01_10-00-00_3.json'])
    })

    it.each(['.txt', ''])('should write files with the extension %j', (extension) => {
      const history = new DirectoryHistory(dirpath, { extension })
      history.add('a', at('10:00:00'))
      history.add('b', at('10:00:00'))
      expect(fs.readdirSync(dirpath).sort()).toEqual(
        [`2026-01-01_10-00-00${extension}`, `2026-01-01_10-00-00_2${extension}`].sort()
      )
      expect(textsOf(history)).toEqual(['b', 'a'])
    })
  })

  describe(DirectoryHistory.prototype.entries.name, () => {
    it('should have none without the directory', () => {
      expect(new DirectoryHistory(dirpath).entries()).toEqual([])
    })

    it('should give them newest first, each with the time of its name', () => {
      const history = new DirectoryHistory(dirpath)
      for (const [text, time] of [
        ['1', '10:00:00'],
        ['2', '10:00:01'],
        ['3', '09:59:59'],
        ['4', '10:00:01'],
      ]) {
        history.add(text, at(time))
      }
      expect(textsOf(history)).toEqual(['4', '2', '1', '3'])
      expect(history.entries()[0].date).toEqual(at('10:00:01'))
    })

    it.each([
      'notes.txt',
      '2026-01-01_10-00-00-old.json',
      // what an editor or the user makes of a copy
      '2026-01-01_10-00-00.json~',
      '2026-01-01_10-00-00.json.bak',
      '2026-01-01_10-00-00.txt',
      // no time
      '2026-99-01_10-00-00.json',
      // a directory
      '2026-01-01_10-00-00.json/mine.txt',
    ])('should leave %j, which is no copy, alone', (name) => {
      fs.outputFileSync(upath.join(dirpath, name), 'mine')
      const history = new DirectoryHistory(dirpath, { max: 1 })
      history.add('a', at('10:00:01'))
      history.add('b', at('10:00:02'))
      expect(textsOf(history)).toEqual(['b'])
      expect(fs.readFileSync(upath.join(dirpath, name), 'utf8')).toBe('mine')
    })

    it('should throw on reading one whose file is gone since', () => {
      const history = new DirectoryHistory(dirpath)
      history.add('a', at('10:00:00'))
      const [entry] = history.entries()
      fs.removeSync(upath.join(dirpath, entry.id))
      expect(() => {
        return entry.read()
      }).toThrow('ENOENT')
    })
  })
})
