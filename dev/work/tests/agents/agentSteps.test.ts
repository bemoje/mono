import { describe } from 'vitest'
import { it } from 'vitest'
import { stepAfter } from '../../src/agents/agentSteps'
import { stepDotOf } from '../../src/agents/agentSteps'

describe(stepDotOf.name, () => {
  it.todo('should give no dot up to 10 minutes, a yellow one past it and a red one past 20')
  it.todo('should be yellow at once when what the step waits for has happened')
})

describe(stepAfter.name, () => {
  it.todo('should keep only the step that runs now, also when the hooks of a call run out of order')
})
