import { CONFIG_FILEPATH } from '../../../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { splitWords } from '../../../src/util/splitWords'
import { vi } from 'vitest'
import { writePreset } from '../../../src/actions/presets/writePreset'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

const savedPresets = () => {
  return fs.readJsonSync(CONFIG_FILEPATH).presets
}

describe(writePreset.name, () => {
  const printed = vi.fn()
  beforeEach(() => {
    fs.emptyDirSync(appData)
    printed.mockReset()
    vi.spyOn(console, 'log').mockImplementation(printed)
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should save the words as a line that is read back as the same words', () => {
    const words = ['-f', 'data/a b', '-t', String.raw`/\bfoo\b/i`, `"quoted"`]
    writePreset('docs', words)
    expect(splitWords(savedPresets().docs)).toEqual(words)
    expect(printed).toHaveBeenCalledExactlyOnceWith(`Saved the preset docs: ${savedPresets().docs}`)
  })

  it('should replace a preset of the name, and keep the others and the rest of the config', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { maxResults: 3, presets: { docs: '-f old', ts: '-e ts' } })
    writePreset('docs', ['-f', 'new'])
    expect(fs.readJsonSync(CONFIG_FILEPATH)).toMatchObject({ maxResults: 3 })
    expect(savedPresets()).toEqual({ docs: '-f new', ts: '-e ts' })
  })

  it('should refuse a name that the config would refuse', () => {
    for (const name of ['', 'a b', '+a', '-a']) {
      expect(() => {
        return writePreset(name, ['-R'])
      }, name).toThrow('The name of a preset has no whitespace, and does not start with + or -.')
    }
    expect(fs.existsSync(CONFIG_FILEPATH)).toBe(false)
  })

  it('should refuse words that are no preset or have a control character, and save nothing', () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { ts: '-e ts' } })
    expect(() => {
      return writePreset('docs', ['docs'])
    }).toThrow('The preset docs has docs, which is no option of a search nor the value of one.')
    expect(() => {
      return writePreset('docs', ['-t', 'a\bb'])
    }).toThrow('The preset docs cannot be read: it has the control character "\\b".')
    expect(() => {
      return writePreset('docs', ['-t', `a' b" c`])
    }).toThrow('No line can hold this word')
    expect(savedPresets()).toEqual({ ts: '-e ts' })
    expect(printed).not.toHaveBeenCalled()
  })
})
