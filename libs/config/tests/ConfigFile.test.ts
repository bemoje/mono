import { ConfigFile } from '../src/ConfigFile'
import type { Data } from '../src/types/Data'
import type { History } from '../src/types/History'
import type { Validation } from '../src/types/Validation'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

type Size = { name: string; size: number }

// Neither JSON nor a file: a config of one line, 'name|size'
class LineData implements Data<Size> {
  written = 0

  constructor(public text?: string) {}

  read() {
    return this.text
  }

  parse(text: string): unknown {
    if (!text.includes('|')) {
      throw new Error(`No config: ${text}`)
    }
    const [name, size] = text.split('|')
    return size ? { name, size: Number(size) } : { name }
  }

  write(content: Size) {
    this.written++
    this.text = `${content.name}|${content.size}`
    return this.text
  }
}

// fills the default into the content it is handed, as TypeBox does
const validation: Validation<Size> = {
  applyDefaults(content: unknown = { name: 'x' }) {
    const size = content as Size
    size.size ??= 1
    if (!size.name || Number.isNaN(size.size)) {
      throw new Error('Not valid')
    }
    return size
  },
}

function memoryHistory() {
  const texts: string[] = []
  const history: History = {
    add(text, date) {
      expect(date).toBeInstanceOf(Date)
      if (texts[0] !== text) {
        texts.unshift(text)
      }
    },
    entries() {
      return texts.map((text, i) => {
        return {
          id: String(texts.length - i),
          date: new Date(),
          read: () => {
            return text
          },
        }
      })
    },
  }
  return { history, texts }
}

function create(text?: string) {
  const data = new LineData(text)
  const { history, texts } = memoryHistory()
  return { data, texts, config: new ConfigFile({ data, validation, history }) }
}

describe(ConfigFile.name, () => {
  it('examples', () => {
    expect(() => {
      const data = new LineData()
      const configFile = new ConfigFile({ data, validation })

      assert.deepStrictEqual(configFile.load(), { name: 'x', size: 1 }, 'defaults')
      assert.strictEqual(data.text, 'x|1', 'written')

      configFile.update((config) => {
        return { ...config, size: 2 }
      })
      assert.strictEqual(data.text, 'x|2', 'updated')

      assert.deepStrictEqual(configFile.restore('y|3'), { name: 'y', size: 3 }, 'restored')
      assert.deepStrictEqual(configFile.reset(), { name: 'x', size: 1 }, 'reset')
    }).not.toThrow()
  })

  describe('constructor', () => {
    it('should have the parts it is handed, and make one instance a call', () => {
      const data = new LineData()
      const { history } = memoryHistory()
      const configFile = new ConfigFile({ data, validation, history })
      expect(configFile).toMatchObject({ data, validation, history })
      expect(new ConfigFile({ data, validation, history })).not.toBe(configFile)
    })
  })

  describe(ConfigFile.prototype.load.name, () => {
    it('should write the defaults when nothing is kept', () => {
      const { config, data, texts } = create()
      expect(config.load()).toEqual({ name: 'x', size: 1 })
      expect(data.text).toBe('x|1')
      expect(texts).toEqual(['x|1'])
    })

    it('should not write a config that filling in the defaults does not change, and keep its text', () => {
      const { config, data, texts } = create('a|2')
      expect(config.load()).toEqual({ name: 'a', size: 2 })
      expect(data.written).toBe(0)
      expect(texts).toEqual(['a|2'])
    })

    it('should write a config that a default changes, also by a validation that changes what it is handed', () => {
      const { config, data, texts } = create('a|')
      expect(config.load()).toEqual({ name: 'a', size: 1 })
      expect(data.text).toBe('a|1')
      expect(texts).toEqual(['a|1'])
    })

    it.each([
      ['cannot be read', 'broken', 'No config'],
      ['is not valid', '|1', 'Not valid'],
    ])('should throw for a text that %s, and change nothing', (_what, text, message) => {
      const { config, data, texts } = create(text)
      expect(() => {
        return config.load()
      }).toThrow(message)
      expect(data.text).toBe(text)
      expect(texts).toEqual([])
    })
  })

  describe(ConfigFile.prototype.update.name, () => {
    it('should write what the change makes of the config, and keep both', () => {
      const { config, data, texts } = create('a|2')
      expect(
        config.update((current) => {
          return { ...current, size: 3 }
        })
      ).toEqual({ name: 'a', size: 3 })
      expect(data.text).toBe('a|3')
      expect(texts).toEqual(['a|3', 'a|2'])
    })

    it('should write nothing for a change that makes no valid config', () => {
      const { config, data } = create('a|2')
      expect(() => {
        return config.update((current) => {
          return { ...current, name: '' }
        })
      }).toThrow('Not valid')
      expect(data.text).toBe('a|2')
    })
  })

  describe(ConfigFile.prototype.reset.name, () => {
    it.each([
      ['', 'a|2'],
      [', also one that cannot be read', 'broken'],
      [', also one that is not valid', '|1'],
    ])('should replace the config with the defaults, and keep the one it had%s', (_what, text) => {
      const { config, data, texts } = create(text)
      expect(config.reset()).toEqual({ name: 'x', size: 1 })
      expect(data.text).toBe('x|1')
      expect(texts).toEqual(['x|1', text])
    })

    it('should write the defaults when nothing is kept', () => {
      const { config, texts } = create()
      config.reset()
      expect(texts).toEqual(['x|1'])
    })
  })

  describe(ConfigFile.prototype.restore.name, () => {
    it('should write the config of the text with its defaults, and keep the one it replaces', () => {
      const { config, data, texts } = create('broken')
      expect(config.restore('b|')).toEqual({ name: 'b', size: 1 })
      expect(data.text).toBe('b|1')
      expect(texts).toEqual(['b|1', 'broken'])
    })

    it.each([
      ['cannot be read', 'worse', 'No config'],
      ['is not valid', '|1', 'Not valid'],
    ])('should throw for a text that %s, and change nothing', (_what, text, message) => {
      const { config, data, texts } = create('a|2')
      expect(() => {
        return config.restore(text)
      }).toThrow(message)
      expect(data.text).toBe('a|2')
      expect(data.written).toBe(0)
      expect(texts).toEqual([])
    })
  })
})
