import { describe } from 'vitest'
import { it } from 'vitest'

describe('agentTexts', () => {
  it.todo(
    "keepAgentText > should keep an agent's brief and report, either first, and give both back whole by its ID"
  )
  it.todo('keepAgentText > should keep the newest report of an agent that stopped twice')
  it.todo('keepAgentText > should cut a text past 256 KB and say how much more there was')
  it.todo('readAgentTexts > should give none for an agent with no texts, and make no database')
  it.todo('keptAgentTexts > should say of each agent whether its brief and its report are kept, never the texts')
})
