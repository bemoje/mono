import type { NewEvent } from '../events/writtenEvent'
import type { WrittenEvent } from '../events/writtenEvent'
import { isObject } from '@bemoje/is/isObject'
import { shortenedText } from '../shortenedText'
import { taskLineOf } from '../works/workNames'
import { workLineOf } from '../works/workNames'

/**
 * What an agent is of: a work, with its role in it when the brief names one, or
 * a task. The hooks learn it from the brief's line `Work: <handle>.<role>` or
 * `Task: <handle>`, or from the task opened for it when it was dispatched.
 */
export type AgentOwner = { readonly work: string; readonly role?: string } | { readonly task: string }

// The most of an agent's last message a report event keeps
const REPORT_MAX_LENGTH = 500
/** The most of a description that a join keeps, and of a brief's first line that stands in for one. */
export const DESCRIPTION_MAX_LENGTH = 120
// The role of an agent whose brief names no role
const DEFAULT_ROLE = 'agent'
// An agent's ID that a tool's response says in its text, maybe as escaped JSON
const AGENT_ID_IN_TEXT = /agentId\\?"?\s*[:=]\s*\\?"?([\w-]+)/

function nonEmptyText(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

/** The brief of the input of a call that starts a sub agent: its prompt. */
export function briefOf(toolInput: unknown): string | undefined {
  return isObject(toolInput) ? nonEmptyText(toolInput.prompt) : undefined
}

/** What a sub agent is sent to do, in one short line: the call's description, else its brief's first line. */
export function descriptionOf(toolInput: unknown): string {
  const input = isObject(toolInput) ? toolInput : {}
  const firstLine = briefOf(input)?.split(/\r?\n/)[0]
  const description = nonEmptyText(input.description) ?? firstLine ?? ''
  return description.replaceAll(/\s+/g, ' ').trim().slice(0, DESCRIPTION_MAX_LENGTH)
}

/**
 * What a brief names by its first line `Work: <handle>.<role>` or `Task: <handle>`: the dispatch hook puts a task's
 * line first, before one the brief had. None when it has neither.
 */
export function ownerNamedIn(brief: string): AgentOwner | undefined {
  for (const line of brief.split(/\r?\n/)) {
    const work = workLineOf(line)
    if (work) {
      return { work: work.handle, ...(work.role ? { role: work.role } : {}) }
    }
    const task = taskLineOf(line)
    if (task !== undefined) {
      return { task }
    }
  }
  return undefined
}

/**
 * The `agent-dispatched` event of the input of a call that starts a sub agent,
 * of its work or task, with Claude Code's ID of the call.
 */
export function dispatchedEventOf(toolInput: unknown, owner: AgentOwner, call: string | undefined): NewEvent {
  const input = isObject(toolInput) ? toolInput : {}
  const kind = nonEmptyText(input.subagent_type)
  const model = nonEmptyText(input.model)
  return {
    type: 'agent-dispatched',
    by: 'hook',
    ...owner,
    what: descriptionOf(input) || '(no description)',
    ...(kind ? { kind } : {}),
    ...(model ? { model } : {}),
    ...(call ? { call } : {}),
  }
}

// The new agent's ID, as the response of the call that started it says it: in a
// field, or in its text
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
 * What the hook after a sub agent is started records: `agent-joined`, the new
 * agent's ID, of the work or task of its dispatch, found by the call's ID; else
 * of what its brief names. One of neither (its dispatch hook failed) has its
 * description for a role. Nothing for a response with no ID.
 */
export function joinedEventOf(
  call: { readonly toolInput: unknown; readonly toolResponse: unknown; readonly id: string | undefined },
  events: readonly WrittenEvent[]
): NewEvent | undefined {
  const agent = agentIdOf(call.toolResponse)
  if (!agent) {
    return undefined
  }
  const what = descriptionOf(call.toolInput)
  const owner = ownerOfDispatch(events, call.id) ?? ownerNamedIn(briefOf(call.toolInput) ?? '')
  if (!owner) {
    return { type: 'agent-joined', by: 'hook', agent, role: what || DEFAULT_ROLE }
  }
  const role = 'role' in owner ? (owner.role ?? DEFAULT_ROLE) : DEFAULT_ROLE
  const ofOwner = 'work' in owner ? { work: owner.work } : { task: owner.task }
  return { type: 'agent-joined', by: 'hook', ...ofOwner, agent, role, ...(what ? { what } : {}) }
}

// The work or task the dispatch of the call `id` is of; none when no dispatch
// has that ID
function ownerOfDispatch(events: readonly WrittenEvent[], id: string | undefined): AgentOwner | undefined {
  const dispatch = id
    ? events.findLast((event) => {
        return event.type === 'agent-dispatched' && event.call === id
      })
    : undefined
  if (dispatch?.type !== 'agent-dispatched') {
    return undefined
  }
  if (dispatch.work) {
    return { work: dispatch.work, ...(dispatch.role ? { role: dispatch.role } : {}) }
  }
  return dispatch.task ? { task: dispatch.task } : undefined
}

/**
 * The `agent-reported` event of the input of the hook that runs when a sub agent
 * stops: the start of its last message, with its work or task when its join
 * named one. Nothing for one of Claude Code's own small agents, which have an
 * empty agent type.
 */
export function reportedEventOf(hookInput: unknown, events: readonly WrittenEvent[]): NewEvent | undefined {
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
    ...(joined?.task ? { task: joined.task } : {}),
    agent,
    did: shortenedReport(last),
    kind,
  }
}

/** The whole last message of a sub agent that stops, from the hook's input. */
export function lastMessageOf(hookInput: unknown): string | undefined {
  return isObject(hookInput) ? nonEmptyText(hookInput.last_assistant_message) : undefined
}

function shortenedReport(last: string | undefined): string {
  return last ? shortenedText(last, REPORT_MAX_LENGTH) : '(it said nothing at its end)'
}
