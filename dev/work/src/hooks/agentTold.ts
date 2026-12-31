import { DESCRIPTION_MAX_LENGTH } from '../agents/agentHookEvents'
import type { WrittenEvent } from '../events/writtenEvent'
import { agentStateAt } from '../agents/agentStatus'
import { allAgentsOf } from '../agents/agentStatus'
import { isObject } from '@bemoje/is/isObject'
import { readAllAgentActivity } from '../database/liveTable'
import { readEvents } from '../database/eventsTable'
import { saveAgentMessage } from '../database/agentMessagesTable'
import { signsOfLifeIn } from '../agents/agentActivity'
import { stringField } from './hookInput'

// Claude Code may add what tells two of a name apart
const REF_PATTERN = /\s*\[[^\]]*\]\s*$/

/**
 * The hook before the lead sends a message: keeps what it tells a sub agent with that agent, for the page of its work.
 * It is named by its ID, or by the description of exactly one that runs. A sub agent's own message, an empty one and one
 * to anything else are passed over. It prints nothing and never refuses.
 */
export function onAgentTold(input: unknown, mainCheckout: string): string {
  if (!isObject(input) || input.agent_id !== undefined) {
    return ''
  }
  const to = stringField(input.tool_input, 'to')
  const text = stringField(input.tool_input, 'message')
  if (!to || !text?.trim()) {
    return ''
  }
  const agent = toldAgentOf(to, mainCheckout)
  if (agent) {
    saveAgentMessage(mainCheckout, { agent, text })
  }
  return ''
}

// None when `to` is no agent that joined and names no one agent that runs
function toldAgentOf(to: string, mainCheckout: string): string | undefined {
  const events = readEvents(mainCheckout)
  return isJoined(events, to) ? to : runningAgentDescribed(to, events, mainCheckout)
}

function isJoined(events: readonly WrittenEvent[], id: string): boolean {
  return events.some((event) => {
    return event.type === 'agent-joined' && event.agent === id
  })
}

function runningAgentDescribed(
  to: string,
  events: readonly WrittenEvent[],
  mainCheckout: string
): string | undefined {
  const name = to.replace(REF_PATTERN, '').replaceAll(/\s+/g, ' ').trim().slice(0, DESCRIPTION_MAX_LENGTH)
  const now = Date.now()
  const described = allAgentsOf(events, signsOfLifeIn(readAllAgentActivity(mainCheckout))).filter((agent) => {
    // A lookup's role is its description
    return (agent.what ?? agent.role) === name && agentStateAt(agent, now) === 'running'
  })
  return described.length === 1 ? described[0]?.id : undefined
}
