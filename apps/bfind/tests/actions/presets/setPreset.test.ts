import { describe } from 'vitest'
import { it } from 'vitest'
import { setPreset } from '../../../src/actions/presets/setPreset'

describe(setPreset.name, () => {
  it.todo('should save the words as a line that is read back as the same words')
  it.todo('should replace a preset of the name, and keep the others')
  it.todo('should refuse a name that the config would refuse')
  it.todo('should refuse words that are no preset, and save nothing')
})
