import { ConfigFile } from '../src/ConfigFile'
import type { ConfigStore } from '../src/types/ConfigStore'
import type { ConfigHistory } from '../src/types/ConfigHistory'
import type { ConfigValidator } from '../src/types/ConfigValidator'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

type Size = { name: string; size: number }

// Neither JSON nor a file: a config of one line, 'name|size'
class LineStore implements ConfigStore<Size> {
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
const validator: ConfigValidator<Size> = {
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
  const history: ConfigHistory = {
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
  const store = new LineStore(text)
  const { history, texts } = memoryHistory()
  return { store, texts, config: new ConfigFile({ store, validator, history }) }
}

describe(ConfigFile.name, () => {
  it('examples', () => {
    expect(() => {
      const store = new LineStore()
      const configFile = new ConfigFile({ store, validator })

      assert.deepStrictEqual(configFile.load(), { name: 'x', size: 1 }, 'defaults')
      assert.strictEqual(store.text, 'x|1', 'written')

      configFile.update((config) => {
        return { ...config, size: 2 }
      })
      assert.strictEqual(store.text, 'x|2', 'updated')

      assert.deepStrictEqual(configFile.restore('y|3'), { name: 'y', size: 3 }, 'restored')
      assert.deepStrictEqual(configFile.reset(), { name: 'x', size: 1 }, 'reset')
    }).not.toThrow()
  })

  describe('constructor', () => {
    it('should have the parts it is handed, and make one instance a call', () => {
      const store = new LineStore()
      const { history } = memoryHistory()
      const configFile = new ConfigFile({ store, validator, history })
      expect(configFile).toMatchObject({ store, validator, history })
      expect(new ConfigFile({ store, validator, history })).not.toBe(configFile)
    })
  })

  describe(ConfigFile.prototype.load.name, () => {
    it('should write the defaults when nothing is kept', () => {
      const { config, store, texts } = create()
      expect(config.load()).toEqual({ name: 'x', size: 1 })
      expect(store.text).toBe('x|1')
      expect(texts).toEqual(['x|1'])
    })

    it('should not write a config that filling in the defaults does not change, and keep its text', () => {
      const { config, store, texts } = create('a|2')
      expect(config.load()).toEqual({ name: 'a', size: 2 })
      expect(store.written).toBe(0)
      expect(texts).toEqual(['a|2'])
    })

    it('should write a config that a default changes, also by a validator that changes what it is handed', () => {
      const { config, store, texts } = create('a|')
      expect(config.load()).toEqual({ name: 'a', size: 1 })
      expect(store.text).toBe('a|1')
      expect(texts).toEqual(['a|1', 'a|'])
    })

    it.each([
      ['cannot be read', 'broken', 'No config'],
      ['is not valid', '|1', 'Not valid'],
    ])('should throw for a text that %s, and change nothing', (_what, text, message) => {
      const { config, store, texts } = create(text)
      expect(() => {
        return config.load()
      }).toThrow(message)
      expect(store.text).toBe(text)
      expect(texts).toEqual([])
    })
  })

  describe('upgrade', () => {
    // a config of before names its name 'title'
    const upgrade = (content: unknown) => {
      const { title, ...rest } = content as { title?: string; size?: number; name?: string }
      return title === undefined ? content : { name: title, ...rest }
    }
    class TitleStore extends LineStore {
      override parse(text: string): unknown {
        const [title, size] = text.split('|')
        return text.startsWith('old ') ? { title: title.slice(4), size: Number(size) } : super.parse(text)
      }
    }
    const createUpgrading = (text: string) => {
      const store = new TitleStore(text)
      const { history, texts } = memoryHistory()
      return { store, texts, config: new ConfigFile({ store, validator, history, upgrade }) }
    }

    it('should save what it makes of a config of before, and keep the text that it replaces', () => {
      const { config, store, texts } = createUpgrading('old a|2')
      expect(config.load()).toEqual({ name: 'a', size: 2 })
      expect(store.text).toBe('a|2')
      expect(texts).toEqual(['a|2', 'old a|2'])
    })

    it('should write nothing for a config of the shape of now', () => {
      const { config, store } = createUpgrading('a|2')
      config.load()
      expect(store.written).toBe(0)
    })

    it('should read a restored text by it too', () => {
      const { config } = createUpgrading('a|2')
      expect(config.restore('old b|3')).toEqual({ name: 'b', size: 3 })
    })

    it('should change nothing when what it makes is not valid, or it throws', () => {
      const { config, store, texts } = createUpgrading('old |2')
      expect(() => {
        return config.load()
      }).toThrow('Not valid')
      const failing = new ConfigFile({
        store,
        validator,
        upgrade: () => {
          throw new Error('Not that shape.')
        },
      })
      expect(() => {
        return failing.load()
      }).toThrow('Not that shape.')
      expect(store.text).toBe('old |2')
      expect(texts).toEqual([])
    })
  })

  describe(ConfigFile.prototype.loadOrDefaults.name, () => {
    it('should give the defaults when nothing is kept, and write nothing', () => {
      const { config, store, texts } = create()
      expect(config.loadOrDefaults()).toEqual({ name: 'x', size: 1 })
      expect(store.text).toBeUndefined()
      expect(texts).toEqual([])
    })

    it('should load the config that there is', () => {
      const { config, store, texts } = create('a|')
      expect(config.loadOrDefaults()).toEqual({ name: 'a', size: 1 })
      expect(store.text).toBe('a|1')
      expect(texts).toEqual(['a|1', 'a|'])
    })
  })

  describe(ConfigFile.prototype.update.name, () => {
    it('should write what the change makes of the defaults when nothing is kept, and only that', () => {
      const { config, texts } = create()
      config.update((current) => {
        return { ...current, size: 3 }
      })
      expect(texts).toEqual(['x|3'])
    })

    it('should write what the change makes of the config, and keep both', () => {
      const { config, store, texts } = create('a|2')
      expect(
        config.update((current) => {
          return { ...current, size: 3 }
        })
      ).toEqual({ name: 'a', size: 3 })
      expect(store.text).toBe('a|3')
      expect(texts).toEqual(['a|3', 'a|2'])
    })

    it('should write nothing for a change that makes no valid config', () => {
      const { config, store } = create('a|2')
      expect(() => {
        return config.update((current) => {
          return { ...current, name: '' }
        })
      }).toThrow('Not valid')
      expect(store.text).toBe('a|2')
    })
  })

  describe(ConfigFile.prototype.reset.name, () => {
    it.each([
      ['', 'a|2'],
      [', also one that cannot be read', 'broken'],
      [', also one that is not valid', '|1'],
    ])('should replace the config with the defaults, and keep the one it had%s', (_what, text) => {
      const { config, store, texts } = create(text)
      expect(config.reset()).toEqual({ name: 'x', size: 1 })
      expect(store.text).toBe('x|1')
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
      const { config, store, texts } = create('broken')
      expect(config.restore('b|')).toEqual({ name: 'b', size: 1 })
      expect(store.text).toBe('b|1')
      expect(texts).toEqual(['b|1', 'broken'])
    })

    it.each([
      ['cannot be read', 'worse', 'No config'],
      ['is not valid', '|1', 'Not valid'],
    ])('should throw for a text that %s, and change nothing', (_what, text, message) => {
      const { config, store, texts } = create('a|2')
      expect(() => {
        return config.restore(text)
      }).toThrow(message)
      expect(store.text).toBe('a|2')
      expect(store.written).toBe(0)
      expect(texts).toEqual([])
    })
  })
})
