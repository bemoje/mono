import { CONFIG_FILEPATH } from '../../../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { printPresets } from '../../../src/actions/presets/printPresets'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

describe(printPresets.name, () => {
  const printed: unknown[] = []
  beforeEach(() => {
    fs.emptyDirSync(appData)
    printed.length = 0
    vi.spyOn(console, 'log').mockImplementation((line) => {
      return void printed.push(line)
    })
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should print the name of each preset and its line as it is typed', () => {
    const regex = String.raw`-t '/\bfoo\b/i'`
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { docs: '-f docs', regex } })
    printPresets()
    expect(printed).toEqual(['docs   -f docs', `regex  ${regex}`])
  })

  it('should print the default preset first, marked as such, and a preset named default as any other', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { defaultPreset: '-n', presets: { default: '-f docs' } })
    printPresets()
    expect(printed).toEqual(['In every search (defaultPreset): -n', 'default  -f docs'])
  })

  it('should say that there is none, and how one is saved', () => {
    printPresets()
    expect(printed).toEqual(['There is no preset. Save one with: bfind presets set <name> <words...>'])
  })
})
