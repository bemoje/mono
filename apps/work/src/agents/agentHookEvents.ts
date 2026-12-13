/**
 * Which piece of work a sub agent is for, as the hooks learn it: its brief's line
 * `Work: <handle>.<role>` names it. The `PreToolUse` hook on `Agent` records the dispatch (`dispatchOf`), the
 * `PostToolUse` hook the new agent's ID, with its piece when it has one (`joinedEventOf`), and the `SubagentStop` hook
 * the report (`reportedEventOf`).
 */
import type { NewWorkEvent } from '../events/workEvent'
import type { WorkEvent } from '../events/workEvent'
import { isObject } from '@bemoje/is/isObject'
import { shortenedText } from '../shortenedText'
import { workLineOf } from '../pieces/pieceNames'

/** The most of an agent's last message an `agent-reported` keeps. */
const REPORT_MAX_LENGTH = 500
/** The most of a description that a join keeps, and of a brief's first line that stands in for one. */
export const DESCRIPTION_MAX_LENGTH = 120
/** The role of an agent whose brief names a piece and no role. */
const DEFAULT_ROLE = 'agent'
/** An `agentId` a tool's response says in its text, maybe as escaped JSON. */
const AGENT_ID_IN_TEXT = /agentId\\?"?\s*[:=]\s*\\?"?([\w-]+)/

function nonEmptyText(value: unknown): string | undefined {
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
  const prompt = nonEmptyText(input.prompt) ?? ''
  const what = nonEmptyText(input.description) ?? prompt.split(/\r?\n/)[0]?.slice(0, DESCRIPTION_MAX_LENGTH)
  const kind = nonEmptyText(input.subagent_type)
  const model = nonEmptyText(input.model)
  const named = workLineOf(prompt)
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
  return AGENT_ID_IN_TEXT.exec(text)?.[1]
}

/**
 * What the `PostToolUse` hook on `Agent` records: `agent-joined`, the new agent's ID, tied to the piece its brief
 * names. One whose brief names none has no piece, and its description for a role. Nothing for a response with no ID.
 */
export function joinedEventOf(toolInput: unknown, toolResponse: unknown): NewWorkEvent | undefined {
  const input = isObject(toolInput) ? toolInput : {}
  const named = workLineOf(briefOf(input) ?? '')
  const agent = agentIdOf(toolResponse)
  if (!agent) {
    return undefined
  }
  const what = nonEmptyText(input.description)?.trim().slice(0, DESCRIPTION_MAX_LENGTH)
  if (!named) {
    return { type: 'agent-joined', by: 'hook', agent, role: what || DEFAULT_ROLE }
  }
  return {
    type: 'agent-joined',
    by: 'hook',
    work: named.handle,
    agent,
    role: named.role ?? DEFAULT_ROLE,
    ...(what ? { what } : {}),
  }
}

/** The brief of an `Agent` call's input: its `prompt`. */
export function briefOf(toolInput: unknown): string | undefined {
  return isObject(toolInput) ? nonEmptyText(toolInput.prompt) : undefined
}

/**
 * The `agent-reported` event of a `SubagentStop` input (`agent_id`, `agent_type`, `last_assistant_message`): the first
 * `REPORT_MAX_LENGTH` characters of its last message, with its piece when an `agent-joined` named one. Nothing for one
 * of Claude Code's own small agents, which have an empty `agent_type`.
 */
export function reportedEventOf(hookInput: unknown, events: readonly WorkEvent[]): NewWorkEvent | undefined {
  if (!isObject(hookInput)) {
    return undefined
  }
  const agent = nonEmptyText(hookInput.agent_id)
  const kind = nonEmptyText(hookInput.agent_type)
  if (!agent || !kind) {
    return undefined
  }
  const last = lastMessageOf(hookInput)?.trim()
  const joined = events.find((event) => {
    return event.type === 'agent-joined' && event.agent === agent
  })
  return {
    type: 'agent-reported',
    by: 'hook',
    ...(joined?.work ? { work: joined.work } : {}),
    agent,
    did: shortenedReport(last),
    kind,
  }
}

/** The whole last message of a `SubagentStop` input. */
export function lastMessageOf(hookInput: unknown): string | undefined {
  return isObject(hookInput) ? nonEmptyText(hookInput.last_assistant_message) : undefined
}

function shortenedReport(last: string | undefined): string {
  return last ? shortenedText(last, REPORT_MAX_LENGTH) : '(it said nothing at its end)'
}
