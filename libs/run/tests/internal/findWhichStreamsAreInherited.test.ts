import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWhichStreamsAreInherited } from '../../src/internal/findWhichStreamsAreInherited'
import { it } from 'vitest'

describe(findWhichStreamsAreInherited.name, () => {
  it('should tell input and output that the child gets of this process, by any option that gives them', () => {
    const inherited = findWhichStreamsAreInherited
    expect(inherited({})).toEqual({ input: false, output: false, other: false })
    expect(inherited({ stdio: 'inherit' })).toEqual({ input: true, output: true, other: false })
    expect(inherited({ stdin: 'inherit' })).toEqual({ input: true, output: false, other: false })
    expect(inherited({ stdio: ['ignore', 'pipe', 2] })).toEqual({ input: false, output: true, other: false })
    expect(inherited({ stdout: process.stdout })).toEqual({ input: false, output: true, other: false })
    expect(inherited({ stdin: ['inherit'] })).toEqual({ input: true, output: false, other: false })
    // More than one value: piped by execa
    expect(inherited({ stdout: ['pipe', 'inherit'] })).toEqual({ input: false, output: false, other: false })
    expect(inherited({ stdio: 'inherit', stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' })).toEqual({
      input: false,
      output: false,
      other: false,
    })
  })

  it('should tell an entry of stdio past the standard three that the child inherits', () => {
    const other = (stdio: unknown[]) => {
      return findWhichStreamsAreInherited({ stdio } as never).other
    }
    expect(other(['ignore', 'pipe', 'pipe', 'pipe'])).toBe(false)
    expect(other(['ignore', 'pipe', 'pipe', 'ignore', 7])).toBe(true)
    expect(other(['ignore', 'pipe', 'pipe', ['inherit']])).toBe(true)
    expect(other(['ignore', 'pipe', 'pipe', process.stderr])).toBe(true)
  })
})
