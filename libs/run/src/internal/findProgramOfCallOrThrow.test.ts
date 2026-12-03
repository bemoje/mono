import { describe } from 'vitest'
import { expect } from 'vitest'
import findProgramAsExecaWouldStartIt from './findProgramAsExecaWouldStartIt'
import findProgramOfCallOrThrow from './findProgramOfCallOrThrow'
import { it } from 'vitest'

describe(findProgramOfCallOrThrow.name, () => {
  it('should find the program of a call, node for a node call, and leave one under a shell to the shell', () => {
    expect(findProgramOfCallOrThrow({ file: 'git', options: {} })).toBe(findProgramAsExecaWouldStartIt('git', {}))
    expect(findProgramOfCallOrThrow({ file: 'a.js', options: { node: true } })).toBe(process.execPath)
    expect(findProgramOfCallOrThrow({ file: 'a.js', options: { node: true, nodePath: 'my-node' } })).toBe(
      'my-node'
    )
    expect(findProgramOfCallOrThrow({ file: 'echo hi', options: { shell: true } })).toBe('echo hi')
  })

  it('should throw before the start, the same on every system, for a program that is not there', () => {
    expect(() => findProgramOfCallOrThrow({ file: 'no-such-program', options: {} })).toThrow(
      'The program no-such-program is not found on the PATH.'
    )
    expect(() => findProgramOfCallOrThrow({ file: './no/such-program', options: {} })).toThrow(
      'The program ./no/such-program is not found.'
    )
  })
})
