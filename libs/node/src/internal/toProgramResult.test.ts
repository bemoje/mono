import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import toProgramResult from './toProgramResult'

const ran = { failed: false, isMaxBuffer: false }
const notStopped = { canceled: false, timedOut: false }

describe(toProgramResult.name, () => {
  it('should give what the program wrote, and how it ended', () => {
    expect(
      toProgramResult(
        { ...ran, exitCode: 2, stdout: 'o', stderr: 'e', all: 'oe' },
        { canceled: true, timedOut: false }
      )
    ).toEqual({
      exitCode: 2,
      stdout: 'o',
      stderr: 'e',
      output: 'oe',
      canceled: true,
      timedOut: false,
      endedBySignal: undefined,
    })
  })

  it('should give 1 for a program that a signal ended, and the signal', () => {
    expect(toProgramResult({ ...ran, failed: true, signal: 'SIGTERM' }, notStopped)).toMatchObject({
      exitCode: 1,
      endedBySignal: 'SIGTERM',
    })
  })

  it('should give empty text for output that was not captured', () => {
    expect(
      toProgramResult({ ...ran, exitCode: 0, stdout: undefined, stderr: undefined }, notStopped)
    ).toMatchObject({
      stdout: '',
      stderr: '',
      output: '',
    })
  })

  it('should throw the error of a program that did not start, or wrote too much', () => {
    const notStarted = Object.assign(new Error('spawn x ENOENT'), { ...ran, failed: true })
    expect(() => toProgramResult(notStarted, notStopped)).toThrow(notStarted)
    const tooMuch = Object.assign(new Error('maxBuffer'), {
      ...ran,
      failed: true,
      signal: 'SIGTERM',
      isMaxBuffer: true,
    })
    expect(() => toProgramResult(tooMuch, notStopped)).toThrow(tooMuch)
  })
})
