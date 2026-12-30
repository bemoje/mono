import { describe } from 'vitest'
import { it } from 'vitest'
import { presetNameProblem } from '../../../src/actions/presets/presetNameProblem'

describe(presetNameProblem.name, () => {
  it.todo('should refuse a name that is empty, has whitespace or starts with + or -, and no other')
})
