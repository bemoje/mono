import { describe } from 'vitest'
import { it } from 'vitest'
import { savePreset } from '../../../src/actions/presets/savePreset'

describe(savePreset.name, () => {
  it.todo('should save the search of the command line as the preset of the name asked')
  it.todo('should write the words of the presets used in their place')
  it.todo('should leave savePreset out of the actions that are saved')
  it.todo('should save nothing when the user cancels')
  it.todo('should refuse a name with whitespace, or with + or - first')
})
