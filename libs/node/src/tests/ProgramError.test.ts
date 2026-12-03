import { ProgramError } from '../ProgramError'
import type { ProgramResult } from '../types/ProgramResult'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const result = (overrides: Partial<ProgramResult> = {}): ProgramResult => {
  return {
    exitCode: 1,
    stdout: '',
    stderr: '',
    output: '',
    canceled: false,
    timedOut: false,
    endedBySignal: undefined,
    ...overrides,
  }
}

describe(ProgramError.name, () => {
  it('should say the command, how it ended and what it wrote, and keep the result', () => {
    const failed = result({ exitCode: 128, stderr: 'fatal: bad revision\n', output: 'fatal: bad revision\n' })
    const error = new ProgramError('git', ['log', '--format=commit %H', ''], failed)
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('ProgramError')
    expect(error.message).toBe('git log "--format=commit %H" "" failed with exit code 128:\nfatal: bad revision')
    expect(error).toMatchObject({ program: 'git', args: ['log', '--format=commit %H', ''], result: failed })
  })

  it('should say when it was canceled, timed out or ended by a signal, and leave out output that is empty', () => {
    expect(new ProgramError('a', [], result({ canceled: true })).message).toBe('a was canceled')
    expect(new ProgramError('a', [], result({ timedOut: true })).message).toBe('a timed out')
    expect(new ProgramError('a', ["it's"], result({ endedBySignal: 'SIGKILL', output: ' \n' })).message).toBe(
      `a "it's" was ended by SIGKILL`
    )
  })
})
