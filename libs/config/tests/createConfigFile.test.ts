import { DirectoryHistory } from '../src/DirectoryHistory'
import { Type } from '@sinclair/typebox'
import { afterEach } from 'vitest'
import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { createConfigFile } from '../src/createConfigFile'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(createConfigFile.name, () => {
  const testDir = getTempDataPath('createConfigFile')
  const filepath = upath.join(testDir, 'config.json')
  const historyDir = upath.join(testDir, 'history')
  const Schema = Type.Object({
    name: Type.String({ default: 'app' }),
    port: Type.Number({ default: 3000, minimum: 1 }),
  })
  const DEFAULTS_TEXT = `{
  "$schema": "./config.schema.json",
  "name": "app",
  "port": 3000
}
`

  beforeEach(async () => {
    await fs.ensureDir(testDir)
  })

  afterEach(async () => {
    await removeWhenFree(testDir)
  })

  const create = () => {
    return createConfigFile(Schema, filepath, { history: { dirpath: historyDir, max: 5 } })
  }
  const textOnDisk = () => {
    return fs.readFileSync(filepath, 'utf8')
  }
  const kept = () => {
    return new DirectoryHistory(historyDir).entries().map((entry) => {
      return entry.read()
    })
  }

  it('examples', () => {
    expect(() => {
      const configFile = createConfigFile(Schema, filepath)

      assert.deepStrictEqual(configFile.load(), { name: 'app', port: 3000 }, 'defaults')

      configFile.update((config) => {
        return { ...config, port: 8080 }
      })
      assert.strictEqual(configFile.load().port, 8080, 'updated')
    }).not.toThrow()
  })

  it('should write the defaults, and the schema beside the file', () => {
    createConfigFile(Schema, filepath).load()
    expect(textOnDisk()).toBe(DEFAULTS_TEXT)
    expect(fs.readJsonSync(upath.join(testDir, 'config.schema.json')).properties.port.default).toBe(3000)
  })

  it('should keep no history unless asked to', () => {
    expect(createConfigFile(Schema, filepath).history).toBeUndefined()
  })

  it('should keep the history where it is said, as many as said, with the extension of the config', () => {
    const configFile = createConfigFile(Schema, upath.join(testDir, 'config.jsonc'), {
      history: { dirpath: historyDir, max: 5 },
    })
    expect(configFile.history).toMatchObject({ dirpath: historyDir, max: 5, extension: '.jsonc' })
    expect(create().history).toMatchObject({ extension: '.json' })
  })

  it.each([
    ['as it writes it', DEFAULTS_TEXT],
    ['by hand, without $schema', '{ "port": 3000, "name": "app" }'],
    ['with a byte order mark', '\uFEFF{"name":"app","port":3000}\r\n'],
  ])('should leave a file that has every setting, written %s, as it is', (_what, text) => {
    fs.writeFileSync(filepath, text)
    const time = new Date(2000, 0, 1)
    fs.utimesSync(filepath, time, time)
    expect(create().load()).toEqual({ name: 'app', port: 3000 })
    expect(textOnDisk()).toBe(text)
    expect(fs.statSync(filepath).mtime).toEqual(time)
    expect(kept()).toEqual([text])
  })

  it('should write in the defaults that a file lacks, after what it has', () => {
    fs.writeFileSync(filepath, '{"port":1,"mine":true}')
    expect(create().load()).toEqual({ port: 1, mine: true, name: 'app' })
    const text = '{\n  "$schema": "./config.schema.json",\n  "port": 1,\n  "mine": true,\n  "name": "app"\n}\n'
    expect(textOnDisk()).toBe(text)
    expect(kept()).toEqual([text, '{"port":1,"mine":true}'])
  })

  it('should keep each config it loads, also one edited by hand, when it differs from the newest', () => {
    const configFile = create()
    configFile.load()
    configFile.load()
    const edited = '{"name":"b","port":1}'
    fs.writeFileSync(filepath, edited)
    configFile.load()
    expect(kept()).toEqual([edited, DEFAULTS_TEXT])
  })

  it.each([
    [
      'update',
      (configFile: ReturnType<typeof create>) => {
        return configFile.update((config) => {
          return { ...config, name: 'c' }
        })
      },
      { name: 'c', port: 1 },
    ],
    [
      'reset',
      (configFile: ReturnType<typeof create>) => {
        return configFile.reset()
      },
      { name: 'app', port: 3000 },
    ],
    [
      'restore',
      (configFile: ReturnType<typeof create>) => {
        return configFile.restore(DEFAULTS_TEXT)
      },
      { name: 'app', port: 3000 },
    ],
  ])('should see on %s what another instance wrote since it loaded, and keep that', (_name, change, config) => {
    const configFile = create()
    configFile.load()
    create().update(() => {
      return { name: 'b', port: 1 }
    })
    const ofAnother = textOnDisk()
    change(configFile)
    expect(fs.readJsonSync(filepath)).toEqual({ $schema: './config.schema.json', ...config })
    expect(kept()).toEqual([textOnDisk(), ofAnother, DEFAULTS_TEXT])
  })

  it.each([
    ['is no JSON', '{', 'is not JSON at line 1, column 2'],
    ['is not as the schema says', '{"port":0}', 'Invalid config.'],
  ])('should leave a file that %s as it is, until it is reset', (_what, text, message) => {
    fs.writeFileSync(filepath, text)
    const configFile = create()
    expect(() => {
      return configFile.load()
    }).toThrow(message)
    expect(textOnDisk()).toBe(text)
    expect(kept()).toEqual([])
    configFile.reset()
    expect(textOnDisk()).toBe(DEFAULTS_TEXT)
    expect(kept()).toEqual([DEFAULTS_TEXT, text])
  })

  it('should restore a text, and change nothing for one that is no config', () => {
    const configFile = create()
    configFile.load()
    expect(() => {
      return configFile.restore('{"port":0}')
    }).toThrow('Invalid config.')
    expect(() => {
      return configFile.restore('{')
    }).toThrow('The text is not JSON')
    expect(textOnDisk()).toBe(DEFAULTS_TEXT)
    expect(configFile.restore('{"$schema":"./elsewhere.json","name":"y","port":2}')).toEqual({
      name: 'y',
      port: 2,
    })
    expect(textOnDisk()).toBe('{\n  "$schema": "./config.schema.json",\n  "name": "y",\n  "port": 2\n}\n')
    expect(kept()).toHaveLength(2)
  })
})
