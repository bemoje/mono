import { describe } from 'vitest'
import { it } from 'vitest'
import { onAgentTold } from '../../src/hooks/agentTold'

describe(onAgentTold.name, () => {
  it.todo('should keep what the lead tells an agent with it, by its ID or its description')
  it.todo("should keep no sub agent's own message, no empty one and none to an unknown name")
})
