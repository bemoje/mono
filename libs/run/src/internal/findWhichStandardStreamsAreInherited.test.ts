import { describe } from 'vitest'
import { expect } from 'vitest'
import findWhichStandardStreamsAreInherited from './findWhichStandardStreamsAreInherited'
import { it } from 'vitest'

describe(findWhichStandardStreamsAreInherited.name, () => {
  it('should tell input and output that the child gets of this process, by any option that gives them', () => {
    const inherited = findWhichStandardStreamsAreInherited
    expect(inherited({})).toEqual({ input: false, output: false })
    expect(inherited({ stdio: 'inherit' })).toEqual({ input: true, output: true })
    expect(inherited({ stdin: 'inherit' })).toEqual({ input: true, output: false })
    expect(inherited({ stdio: ['ignore', 'pipe', 2] })).toEqual({ input: false, output: true })
    expect(inherited({ stdout: process.stdout })).toEqual({ input: false, output: true })
    expect(inherited({ stdin: ['inherit'] })).toEqual({ input: true, output: false })
    // More than one value: piped by execa
    expect(inherited({ stdout: ['pipe', 'inherit'] })).toEqual({ input: false, output: false })
    expect(inherited({ stdio: 'inherit', stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' })).toEqual({
      input: false,
      output: false,
    })
  })
})
