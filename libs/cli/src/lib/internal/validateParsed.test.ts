import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { validateParsed } from './validateParsed'

describe(validateParsed.name, () => {
  it('should name an unknown option by its long name when it is not told how the flag was written', () => {
    expect(validateParsed([], { zz: true }, [], [])).toEqual(['Unknown option --zz'])
  })

  it('should name an unknown option as it was written when it is told', () => {
    expect(validateParsed([], { z: true }, [], [], { z: '-z' })).toEqual(['Unknown option -z'])
  })

  it('should give undefined when nothing is wrong', () => {
    expect(validateParsed([], {}, [], [])).toBeUndefined()
  })
})
