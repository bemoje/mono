import { CONFIG_FILEPATH } from '../../../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { savePreset } from '../../../src/actions/presets/savePreset'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

/** The user, who is asked a name: no prompt in a test. */
const asked = vi.hoisted(() => {
  return { text: vi.fn(), cancelled: Symbol('cancelled') }
})

vi.mock('@clack/prompts', () => {
  return {
    text: asked.text,
    isCancel: (value: unknown) => {
      return value === asked.cancelled
    },
  }
})

const savedPresets = () => {
  return fs.readJsonSync(CONFIG_FILEPATH).presets
}

describe(savePreset.name, () => {
  beforeEach(() => {
    fs.emptyDirSync(appData)
    asked.text.mockReset().mockResolvedValue('mine')
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should save the search of the command line as the preset of the name asked', async () => {
    await savePreset(['-f', 'a b', '-t', 'x', '-R'])
    expect(savedPresets()).toEqual({ mine: `-f 'a b' -t x -R` })
  })

  it('should write the words of the presets used in their place', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { docs: '-f docs -R', ts: '-e ts -c y' } })
    await savePreset(['+docs', '+ts', '-t', 'x'])
    expect(savedPresets().mine).toBe('-f docs -R -e ts -c y -t x')
    // What is said otherwise wins over what a preset says
    await savePreset(['+docs', '+ts', '--no-relative', '-c', 'x'])
    expect(savedPresets().mine).toBe('-f docs --no-relative -e ts -c x')
  })

  it('should leave savePreset out of the actions that are saved', async () => {
    await savePreset(['-t', 'x', '-a', 'savePreset', 'print'])
    expect(savedPresets().mine).toBe('-t x -a print')
    await savePreset(['-t', 'x', '-a', 'savePreset'])
    expect(savedPresets().mine).toBe('-t x')
  })

  it('should save nothing when the user cancels', async () => {
    asked.text.mockResolvedValue(asked.cancelled)
    await savePreset(['-R'])
    expect(fs.existsSync(CONFIG_FILEPATH)).toBe(false)
  })

  it('should refuse a name with whitespace, or with + or - first', async () => {
    await savePreset(['-R'])
    const { validate } = asked.text.mock.calls[0][0]
    for (const name of ['a b', '+a', '-a', undefined]) {
      expect(validate(name), name).toBe('The name of a preset has no whitespace, and does not start with + or -.')
    }
    expect(validate('mine')).toBeUndefined()
  })
})
