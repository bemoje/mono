import { CONFIG_FILEPATH } from '../constants'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { printFileTypes } from '../actions/config/printFileTypes'
import { stripVTControlCharacters } from 'node:util'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

describe(printFileTypes.name, () => {
  it('should print each type with its globs, a line each, and mark those of the config', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { types: { mine: ['*.x', 'Minefile'], ts: ['only.ts'], md: [] } })
    const print = vi.spyOn(console, 'log').mockImplementation(() => {})
    printFileTypes()
    const lines = stripVTControlCharacters(String(print.mock.calls[0][0])).split('\n')
    print.mockRestore()

    expect(lines).toContain('mine: *.x, Minefile  (config)')
    expect(lines).toContain('ts: only.ts  (config)')
    expect(lines).toContain('rust: *.rs')
    expect(
      lines.some((line) => {
        return line.startsWith('md:')
      })
    ).toBe(false)
    expect(lines).toEqual(lines.toSorted())
  })
})
