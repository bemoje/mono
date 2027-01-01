import { CONFIG_FILEPATH } from '../src/constants'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { loadConfig } from '../src/loadConfig'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

describe(loadConfig.name, () => {
  beforeEach(() => {
    return fs.emptyDirSync(appData)
  })

  const load = (config: object) => {
    fs.outputJsonSync(CONFIG_FILEPATH, config)
    return loadConfig()
  }

  it('should give the config when every preset can be read', () => {
    const presets = { docs: '-f docs', regex: `-t '/a b/i' -a -c`, both: '-p docs regex' }
    const defaultPreset = '-n --no-interactive'
    expect(load({ maxResults: 3, presets, defaultPreset })).toMatchObject({
      maxResults: 3,
      presets,
      defaultPreset,
    })
  })

  it('should fail for a default preset that cannot be read, naming it and what to write', () => {
    expect(() => {
      return load({ defaultPreset: '-A' })
    }).toThrow('The defaultPreset cannot be read: Unknown option -A\nWrite -a for -A.')
  })

  it('should fail for a preset that cannot be read, naming it', () => {
    expect(() => {
      return load({ presets: { docs: '-f docs', broken: '--nosuch' } })
    }).toThrow('The preset broken cannot be read: Unknown option --nosuch')
  })

  it('should fail for a preset with a word that has no option before it', () => {
    expect(() => {
      return load({ presets: { docs: 'docs' } })
    }).toThrow('The preset docs has docs, which is no option nor the value of one.')
  })

  it('should fail for a preset that names itself', () => {
    expect(() => {
      return load({ presets: { a: '-p b', b: '-p a' } })
    }).toThrow('names itself: a > b > a')
  })

  it('should fail for a preset with a control character, as JSON makes of a backslash written once', () => {
    expect(() => {
      return load({ presets: { a: '-t \b' } })
    }).toThrow('A backslash in a JSON string is written twice')
  })

  it('should give a config of before, which has the default actions that there are no longer', () => {
    expect(() => {
      return load({ defaultActions: ['ask', 'copyCommand'] })
    }).not.toThrow()
  })
})
