import { CONFIG_FILEPATH } from '../../../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { defaultPreset } from '../../../src/actions/presets/defaultPreset'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

const saved = () => {
  return fs.readJsonSync(CONFIG_FILEPATH).defaultPreset
}

describe(defaultPreset.name, () => {
  const log = vi.fn()

  beforeEach(() => {
    fs.emptyDirSync(appData)
    log.mockClear()
    vi.spyOn(console, 'log').mockImplementation(log)
    vi.stubEnv('MSYSTEM', undefined)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('should save the words as a preset keeps them', () => {
    defaultPreset(['-nAe', 'ts'])
    expect(saved()).toBe('-e ts -n -A')
    expect(log).toHaveBeenLastCalledWith('Saved the defaultPreset: -e ts -n -A')
  })

  it('should print it, and say how to set one when there is none', () => {
    defaultPreset([])
    expect(log).toHaveBeenLastCalledWith(expect.stringContaining('bfind presets default <words...>'))
    defaultPreset(['--no-line-numbers'])
    defaultPreset([])
    expect(log).toHaveBeenLastCalledWith('--no-line-numbers')
  })

  it('should empty it with clear, also one that cannot be read', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { defaultPreset: '-R' })
    defaultPreset([], { clear: true })
    expect(saved()).toBe('')
  })

  it('should refuse what a preset cannot have, and words with clear, and save nothing', () => {
    for (const words of [['--nosuch'], ['src'], ['-R']]) {
      expect(() => {
        return defaultPreset(words)
      }, words.join(' ')).toThrow()
    }
    expect(() => {
      return defaultPreset(['-n'], { clear: true })
    }).toThrow('--clear empties the defaultPreset')
    expect(fs.existsSync(CONFIG_FILEPATH)).toBe(false)
  })
})
