import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { limitMsOfStep } from '../../../src/lib/steps/limitMsOfStep'
import { minutesToMs } from '@bemoje/date/minutesToMs'

const LIMITS = { minutes: 10, minutesOfStep: { 'vitest prepush': 30, 'run-examples': 2 } } as const

describe(limitMsOfStep.name, () => {
  it('should give the step the limit the repo config gives it by its name, without its flags', () => {
    expect(limitMsOfStep('vitest prepush', LIMITS)).toBe(minutesToMs(30))
    expect(limitMsOfStep('vitest prepush --debug', LIMITS)).toBe(minutesToMs(30))
    expect(limitMsOfStep('run-examples --since-push', LIMITS)).toBe(minutesToMs(2))
  })

  it('should give a step with none of its own the limit of every step', () => {
    expect(limitMsOfStep('vitest precommit', LIMITS)).toBe(minutesToMs(10))
  })
})
