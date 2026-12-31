import { createMatcher } from '../../src/util/createMatcher'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(createMatcher.name, () => {
  it('should match nothing without regexes and globs', () => {
    const isMatch = createMatcher([], [], { nocase: true })
    expect(['', 'a', '.env'].some(isMatch)).toBe(false)
  })

  it('should match what one of the regexes matches, anywhere in it', () => {
    const isMatch = createMatcher(['^a', 'x$'], [], { nocase: false })
    expect(['a.ts', 'max', 'A.TS', 'b'].map(isMatch)).toEqual([true, true, false, false])
  })

  it('should match what one of the globs matches as a whole, a dot first too', () => {
    const isMatch = createMatcher([], ['{.,}cache', 'b*', '*.ts'], { nocase: false })
    expect(['.cache', 'cache', 'b', 'a.ts', '.ts', 'mycache', 'a.tsx'].map(isMatch)).toEqual([
      true,
      true,
      true,
      true,
      true,
      false,
      false,
    ])
  })

  it('should ignore case only when told to, for regexes and globs', () => {
    expect(['A.TS', '.ENV', 'Ab'].map(createMatcher(['^ab$'], ['*.ts', '.env'], { nocase: true }))).toEqual([
      true,
      true,
      true,
    ])
    expect(['A.TS', '.ENV', 'Ab'].map(createMatcher(['^ab$'], ['*.ts', '.env'], { nocase: false }))).toEqual([
      false,
      false,
      false,
    ])
  })
})
