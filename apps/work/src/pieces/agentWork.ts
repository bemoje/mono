/**
 * Which piece of work a sub agent is for, as the hooks learn it (README, "Agents"): its brief's line
 * `Work: <handle>.<role>` names it. The `PreToolUse` hook on `Agent` records the dispatch (`dispatchOf`), the
 * `PostToolUse` hook ties the new agent's ID to the piece (`joinedOf`), and the `SubagentStop` hook records the
 * report (`reportedOf`).
 */
import type { NewWorkEvent } from '../events/workEvents'
import type { WorkEvent } from '../events/workEvents'
import { workOfText } from './workNames'

/** The most of an agent's last message an `agent-reported` keeps. */
const REPORT_LENGTH = 500
/** The most of a brief's first line that stands in for a description. */
const WHAT_LENGTH = 120
/** The role of an agent whose brief names a piece and no role. */
const NO_ROLE = 'agent'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

/**
 * What the `PreToolUse` hook on `Agent` does with the call's input (`description`, `prompt`, `subagent_type`,
 * `model`): the `agent-dispatched` event, and what to say to the lead when the brief names a piece that is not open.
 * A brief with no `Work:` line is fine: most agents belong to no piece.
 */
export function dispatchOf(
  toolInput: unknown,
  openHandles: readonly string[]
): { event: NewWorkEvent; say?: string } {
  const input = isObject(toolInput) ? toolInput : {}
  const prompt = textOf(input.prompt) ?? ''
  const what = textOf(input.description) ?? prompt.split(/\r?\n/)[0]?.slice(0, WHAT_LENGTH)
  const kind = textOf(input.subagent_type)
  const model = textOf(input.model)
  const named = workOfText(prompt)
  const isOpen = named !== undefined && openHandles.includes(named.handle)
  const event: NewWorkEvent = {
    type: 'agent-dispatched',
    by: 'hook',
    ...(isOpen ? { work: named.handle } : {}),
    what: what || '(no description)',
    ...(named?.role ? { role: named.role } : {}),
    ...(kind ? { kind } : {}),
    ...(model ? { model } : {}),
  }
  if (!named || isOpen) {
    return { event }
  }
  return {
    event,
    say: `The brief names ${named.handle}, which is no open piece of work (yarn work find gives the open ones). The agent starts all the same, and is counted with the agents that have no piece.`,
  }
}

/** The new agent's ID in a `PostToolUse` on `Agent`: `tool_response.agentId`, or an `agentId: <id>` its text says. */
function agentIdOf(toolResponse: unknown): string | undefined {
  if (
    isObject(toolResponse) &&
    typeof toolResponse.agentId === 'string' &&
    /^[\w-]+$/.test(toolResponse.agentId)
  ) {
    return toolResponse.agentId
  }
  const text = typeof toolResponse === 'string' ? toolResponse : JSON.stringify(toolResponse ?? '')
  return /agentId\\?"?\s*[:=]\s*\\?"?([\w-]+)/.exec(text)?.[1]
}

/**
 * What the `PostToolUse` hook on `Agent` records: `agent-joined`, which ties the new agent's ID to the piece its
 * brief names. Nothing for a brief that names no piece, or a response with no ID.
 */
export function joinedOf(toolInput: unknown, toolResponse: unknown): NewWorkEvent | undefined {
  const input = isObject(toolInput) ? toolInput : {}
  const named = workOfText(textOf(input.prompt) ?? '')
  const agent = agentIdOf(toolResponse)
  if (!named || !agent) {
    return undefined
  }
  const what = textOf(input.description)
  return {
    type: 'agent-joined',
    by: 'hook',
    work: named.handle,
    agent,
    role: named.role ?? NO_ROLE,
    ...(what ? { what } : {}),
  }
}

/**
 * The `agent-reported` event of a `SubagentStop` input (`agent_id`, `agent_type`, `last_assistant_message`): the first
 * 500 characters of its last message, with its piece when an `agent-joined` named one. Nothing for one of Claude
 * Code's own small agents, which have an empty `agent_type`.
 */
export function reportedOf(hookInput: unknown, events: readonly WorkEvent[]): NewWorkEvent | undefined {
  if (!isObject(hookInput)) {
    return undefined
  }
  const agent = textOf(hookInput.agent_id)
  const kind = textOf(hookInput.agent_type)
  if (!agent || !kind) {
    return undefined
  }
  const last = textOf(hookInput.last_assistant_message)?.trim()
  const joined = events.find((event) => {
    return event.type === 'agent-joined' && event.agent === agent
  })
  return {
    type: 'agent-reported',
    by: 'hook',
    ...(joined?.work ? { work: joined.work } : {}),
    agent,
    did: cutReport(last),
    kind,
  }
}

function cutReport(last: string | undefined): string {
  if (!last) {
    return '(it said nothing at its end)'
  }
  return last.length > REPORT_LENGTH ? `${last.slice(0, REPORT_LENGTH - 3)}...` : last
}
