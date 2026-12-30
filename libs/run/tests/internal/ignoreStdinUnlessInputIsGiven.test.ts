import { describe } from 'vitest'
import { expect } from 'vitest'
import { ignoreStdinUnlessInputIsGiven } from '../../src/internal/ignoreStdinUnlessInputIsGiven'
import { it } from 'vitest'

describe(ignoreStdinUnlessInputIsGiven.name, () => {
  it('should ignore stdin when the caller did not say what the child reads', () => {
    expect(ignoreStdinUnlessInputIsGiven({ all: true })).toEqual({ all: true, stdin: 'ignore' })
  })

  it('should leave the options as they are when it did', () => {
    for (const options of [
      { stdin: 'pipe' },
      { stdio: 'inherit' },
      { input: 'x' },
      { inputFile: 'a.txt' },
    ] as const) {
      expect(ignoreStdinUnlessInputIsGiven(options)).toBe(options)
    }
  })
})
