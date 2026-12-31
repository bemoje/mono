import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { newEvent } from '../helpers/fixtures'
import { onAgentTold } from '../../src/hooks/agentTold'
import { readAgentMessages } from '../../src/database/agentMessagesTable'
import { useTempRepo } from '../helpers/tempRepo'
import { writeEvents } from '../helpers/tempRepo'

const repo = useTempRepo()
const AGENTS = ['a1', 'a2', 'a3'] as const

/** Three agents that joined now, and so run: the last two were sent to do the same. */
function joinAgents(): void {
  const joined = [
    { agent: 'a1', what: 'Build the front page' },
    { agent: 'a2', what: 'Look it up' },
    { agent: 'a3', what: 'Look it up' },
  ].map((agent) => {
    return newEvent('agent-joined', { ...agent, role: 'agent' })
  })
  writeEvents(repo.path, new Date().toISOString(), ...joined)
}

const send = (to: string, message: string, more: object = {}) => {
  return onAgentTold({ tool_input: { to, message }, ...more }, repo.path)
}

/** What each agent was told. */
const told = () => {
  return AGENTS.map((agent) => {
    return readAgentMessages(repo.path, agent).map(({ text }) => {
      return text
    })
  })
}

describe(onAgentTold.name, () => {
  it('should keep what the lead tells an agent with it, by its ID or its description', () => {
    joinAgents()

    const printed = [send('a2', 'by its ID'), send('Build the front page [a1b2]', 'by its description')]

    expect(told()).toEqual([['by its description'], ['by its ID'], []])
    expect(printed).toEqual(['', ''])
  })

  it("should keep no sub agent's own message, no empty one and none to an unknown name", () => {
    joinAgents()

    send('a1', 'from a sub agent', { agent_id: 'a2' })
    send('a1', ' \n ')
    send('a9', 'to no agent')
    send('Look it up', 'to two of one name')

    expect(told()).toEqual([[], [], []])
  })
})
