import { describe } from 'vitest'
import { it } from 'vitest'
import { writePreset } from '../../../src/actions/presets/writePreset'

describe(writePreset.name, () => {
  it.todo('should save the words as a line that is read back as the same words')
  it.todo('should replace a preset of the name, and keep the others and the rest of the config')
  it.todo('should refuse a name that the config would refuse')
  it.todo('should refuse words that are no preset or have a control character, and save nothing')
})
