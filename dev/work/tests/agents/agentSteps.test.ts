import { describe } from 'vitest'
import { expect } from 'vitest'
import { gatherStatus } from '../../src/status/gatherStatus'
import { gitSaying } from '../helpers/fixtures'
import { it } from 'vitest'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { newEvent } from '../helpers/fixtures'
import { saveAgentStep } from '../../src/database/liveTable'
import { stepAfter } from '../../src/agents/agentSteps'
import { stepDotOf } from '../../src/agents/agentSteps'
import type { AgentStep } from '../../src/agents/agentSteps'
import type { StepChange } from '../../src/agents/agentSteps'
import { useTempRepo } from '../helpers/tempRepo'
import { WRITTEN_AT } from '../helpers/fixtures'
import { writeEvents } from '../helpers/tempRepo'

const atSecond = (second: number) => {
  return new Date(Date.parse(WRITTEN_AT) + second * 1000).toISOString()
}

describe(stepDotOf.name, () => {
  const repo = useTempRepo()

  it('should give no dot up to 10 minutes, a yellow one past it and a red one past 20', () => {
    const dotAt = (ageMs: number) => {
      return stepDotOf({ ageMs, isWaitOver: false })
    }
    expect([0, minutesToMs(10), minutesToMs(10) + 1].map(dotAt)).toEqual([undefined, undefined, 'yellow'])
    expect([minutesToMs(20), minutesToMs(20) + 1].map(dotAt)).toEqual(['yellow', 'red'])
  })

  it('should be yellow at once when what the step waits for has happened', () => {
    expect(stepDotOf({ ageMs: 0, isWaitOver: true })).toBe('yellow')
    expect(stepDotOf({ ageMs: minutesToMs(21), isWaitOver: true })).toBe('red')
    const [, question] = writeEvents(
      repo.path,
      WRITTEN_AT,
      newEvent('work-opened', { work: 'w-1-x', title: 'x' }),
      newEvent('awaiting-owner', { question: 'Build it?', options: ['a', 'b'], pick: 'a' }),
      newEvent('agent-joined', { work: 'w-1-x', agent: 'a1', role: 'builder' })
    )
    const waitsFor = { what: 'answer', name: 'Q1' }
    saveAgentStep(repo.path, 'a1', { isStart: true, call: 'c1', at: atSecond(1), what: 'Bash: wait', waitsFor })
    const shownStep = () => {
      const how = { run: gitSaying(), laws: [], now: Date.parse(atSecond(2)) }
      return gatherStatus(repo.path, how).works[0]?.agents[0]?.step
    }
    expect(shownStep()).not.toHaveProperty('dot')
    // there is one: the question was written
    writeEvents(repo.path, atSecond(1), newEvent('settled', { event: question!.id, how: 'answered', answer: 'a' }))
    expect(shownStep()).toMatchObject({ dot: 'yellow', ageMs: 1000 })
  })
})

describe(stepAfter.name, () => {
  const startOf = (call: string, second: number): StepChange => {
    return { isStart: true, call, at: atSecond(second), what: `Read: ${call}` }
  }
  const endOf = (call: string, second: number): StepChange => {
    return { isStart: false, call, at: atSecond(second) }
  }
  const stepOf = (...changes: StepChange[]) => {
    return changes.reduce<AgentStep | undefined>(stepAfter, undefined)
  }

  it('should keep only the step that runs now, also when the hooks of a call run out of order', () => {
    const running = { call: 'c2', since: atSecond(3), what: 'Read: c2' }
    expect(stepOf(startOf('c1', 1))).toEqual({ call: 'c1', since: atSecond(1), what: 'Read: c1' })
    expect(stepOf(startOf('c1', 1), endOf('c1', 2))).toEqual({ call: 'c1', since: atSecond(2) })
    expect(stepOf(startOf('c1', 1), endOf('c1', 2), startOf('c2', 3))).toEqual(running)
    // The start of a call comes after its end
    expect(stepOf(endOf('c1', 2), startOf('c1', 3))).toEqual({ call: 'c1', since: atSecond(2) })
    // The start of an earlier call comes after a later one started
    expect(stepOf(startOf('c2', 3), startOf('c1', 2))).toEqual(running)
    // The end of an earlier call comes while a later one runs
    expect(stepOf(startOf('c1', 1), startOf('c2', 3), endOf('c1', 4))).toEqual(running)
  })
})
