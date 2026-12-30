import { CONFIG_FILEPATH } from '../../../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { removePreset } from '../../../src/actions/presets/removePreset'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

describe(removePreset.name, () => {
  const printed = vi.fn()
  beforeEach(() => {
    fs.emptyDirSync(appData)
    printed.mockReset()
    vi.spyOn(console, 'log').mockImplementation(printed)
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should remove the preset of the name, also while another cannot be read', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { maxResults: 3, presets: { docs: '-f docs', broken: `-t 'a` } })
    removePreset('docs')
    expect(fs.readJsonSync(CONFIG_FILEPATH)).toMatchObject({ maxResults: 3, presets: { broken: `-t 'a` } })
    expect(Object.keys(fs.readJsonSync(CONFIG_FILEPATH).presets)).toEqual(['broken'])
    expect(printed).toHaveBeenCalledExactlyOnceWith('Removed the preset docs.')
  })

  it('should throw when there is no preset of the name', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { docs: '-f docs' } })
    for (const name of ['doc', 'constructor']) {
      expect(() => {
        return removePreset(name)
      }).toThrow(`There is no preset ${name}.`)
    }
    expect(fs.readJsonSync(CONFIG_FILEPATH).presets).toEqual({ docs: '-f docs' })
    expect(printed).not.toHaveBeenCalled()
  })
})
