import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { presetNameProblem } from '../../../src/actions/presets/presetNameProblem'

describe(presetNameProblem.name, () => {
  it('should refuse a name that is empty, has whitespace or starts with + or -, and no other', () => {
    for (const name of ['', 'a b', 'a\tb', ' a', 'a ', '+a', '-a', '+', '-']) {
      expect(presetNameProblem(name), JSON.stringify(name)).toBe(
        'The name of a preset has no whitespace, and does not start with + or -.'
      )
    }
    for (const name of ['a', 'docs', 'ts.src', 'a-b', 'a+b', '@x', `it's`]) {
      expect(presetNameProblem(name), name).toBeUndefined()
    }
  })
})
