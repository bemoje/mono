import { describe } from 'vitest'
import { it } from 'vitest'
import { setPreset } from '../../../src/actions/presets/setPreset'

describe(setPreset.name, () => {
  it.todo('should save the words as they are given')
  it.todo('should write each option as a word of its own where a preset reads the words otherwise, as -tfoo')
  it.todo(
    'should refuse what the command line refuses, as an unknown option or a word without an option, and save nothing'
  )
  it.todo('should fail for a regex that Git Bash made a path')
})
