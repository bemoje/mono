import type { AgentWork } from '../agents/agentHookEvents'
import type { RunGit } from '../git/runGit'
import type { WrittenEvent } from '../events/writtenEvent'
import { agentStartedOutput } from './hookOutput'
import { appendEvents } from '../database/eventsTable'
import { briefOf } from '../agents/agentHookEvents'
import { denyOutput } from './hookOutput'
import { dispatchedEventOf } from '../agents/agentHookEvents'
import { gatherStatus } from '../status/gatherStatus'
import { holdOf } from '../works/holds'
import { onHoldWords } from '../works/holds'
import { isObject } from '@bemoje/is/isObject'
import { joinedEventOf } from '../agents/agentHookEvents'
import { lastMessageOf } from '../agents/agentHookEvents'
import { readEvents } from '../database/eventsTable'
import { readLawBook } from '../laws/lawBookFile'
import { refreshStatus } from '../status/statusFile'
import { reportedEventOf } from '../agents/agentHookEvents'
import { runGit } from '../git/runGit'
import { saveAgentStart } from '../database/liveTable'
import { saveAgentStep } from '../database/liveTable'
import { saveAgentText } from '../database/agentTextsTable'
import { stepChangeOf } from '../agents/agentSteps'
import { stringField } from './hookInput'
import { subtaskOfRole } from '../works/subtaskOrder'
import { subtaskRefusal } from '../works/subtaskOrder'
import { toError } from '@bemoje/fn/toError'
import { workNamedIn } from '../agents/agentHookEvents'
import { worksOf } from '../works/works'

/**
 * The hook before a sub agent is started: refuses a brief that names a work that is not open or is held, and a subtask
 * out of order; else records the dispatch, of the work the brief names or of none. The agent has no ID yet.
 */
export function onAgentDispatched(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  const toolInput = isObject(input) ? input.tool_input : undefined
  const refusal = briefRefusalOf(toolInput, mainCheckout, run)
  if (refusal) {
    return denyOutput(refusal)
  }
  const named = workNamedIn(briefOf(toolInput) ?? '')
  appendEvents(mainCheckout, [dispatchedEventOf(toolInput, named, stringField(input, 'tool_use_id'))])
  noteStepOfDispatcher(input, mainCheckout)
  return ''
}

// A sub agent that starts one has a step: the call. The lead has none
function noteStepOfDispatcher(input: unknown, mainCheckout: string): void {
  const agent = stringField(input, 'agent_id')
  if (agent) {
    saveAgentStep(mainCheckout, agent, stepChangeOf(input, new Date().toISOString(), mainCheckout))
  }
}

// Why the agent may not start: the work its brief names is not open or is held,
// or the subtask it names is out of order. It fails open: on its own error it
// lets the agent start, and says so on stderr.
function briefRefusalOf(toolInput: unknown, mainCheckout: string, run: RunGit): string | undefined {
  try {
    const named = workNamedIn(briefOf(toolInput) ?? '')
    if (!named) {
      return undefined
    }
    const events = readEvents(mainCheckout)
    return (
      notOpenRefusalOf(named, events) ??
      holdRefusalOf(named, events) ??
      subtaskRefusalOf(named, toolInput, { mainCheckout, run })
    )
  } catch (error) {
    process.stderr.write(`The check of the brief of a sub agent failed, so it starts: ${toError(error).message}\n`)
    return undefined
  }
}

function notOpenRefusalOf({ work }: AgentWork, events: readonly WrittenEvent[]): string | undefined {
  const isOpen = worksOf(events).some((one) => {
    return one.handle === work && !one.closed
  })
  return isOpen
    ? undefined
    : `${work} is not open (yarn work find gives the open works). Name an open work, or none for a lookup.`
}

function holdRefusalOf({ work }: AgentWork, events: readonly WrittenEvent[]): string | undefined {
  const hold = holdOf(events, work)
  return hold && `${onHoldWords(work, hold.until)}: no sub agent starts on it before`
}

// None for a role that is no subtask
function subtaskRefusalOf(
  named: AgentWork,
  toolInput: unknown,
  where: { readonly mainCheckout: string; readonly run: RunGit }
): string | undefined {
  if (named.role === undefined) {
    return undefined
  }
  // No laws: they decide nothing of a work's stage, and a broken law book
  // does not stop this
  const status = gatherStatus(where.mainCheckout, { run: where.run, laws: [] }).works.find((one) => {
    return one.work.handle === named.work && !one.work.closed
  })
  const subtask = status && subtaskOfRole(named.role)
  if (!status || !subtask) {
    return undefined
  }
  const model = isObject(toolInput) && typeof toolInput.model === 'string' ? toolInput.model : undefined
  const work = {
    handle: named.work,
    stage: status.stage,
    ...(status.definition ? { definition: status.definition } : {}),
  }
  return subtaskRefusal(subtask, model ? { model } : {}, work)
}

/**
 * The hook after the call that starts a sub agent: records `agent-joined` when the response gives an ID, of the work
 * of its dispatch (by the call's ID), and keeps the brief. A foreground agent joins after its report.
 */
export function onAgentJoined(input: unknown, mainCheckout: string): string {
  if (isObject(input)) {
    recordJoin(input, mainCheckout)
    noteStepOfDispatcher(input, mainCheckout)
  }
  return ''
}

function recordJoin(input: Record<PropertyKey, unknown>, mainCheckout: string): void {
  const call = {
    toolInput: input.tool_input,
    toolResponse: input.tool_response,
    id: stringField(input, 'tool_use_id'),
    session: stringField(input, 'session_id'),
  }
  const event = joinedEventOf(call, readEvents(mainCheckout))
  if (!event?.agent) {
    return
  }
  appendEvents(mainCheckout, [event])
  const brief = briefOf(call.toolInput)
  if (brief) {
    saveAgentText(mainCheckout, { agent: event.agent, kind: 'brief', text: brief })
  }
}

/**
 * The hook at a sub agent's stop: records `agent-reported` with the first of the agent's last message, keeps the whole
 * message, and writes the status file.
 */
export function onAgentReported(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  const event = reportedEventOf(input, readEvents(mainCheckout))
  if (!event?.agent) {
    return ''
  }
  appendEvents(mainCheckout, [event])
  const report = lastMessageOf(input)
  if (report) {
    saveAgentText(mainCheckout, { agent: event.agent, kind: 'report', text: report })
  }
  refreshStatusQuietly(mainCheckout, run)
  return ''
}

function refreshStatusQuietly(mainCheckout: string, run: RunGit): void {
  try {
    refreshStatus(mainCheckout, run)
  } catch {
    // Made again by the next command or hook
  }
}

/**
 * The hook at a sub agent's start, and again when it is sent on: notes that it runs, and gives it the laws as added
 * context. A general-purpose sub agent is given the project's instructions already; the Explore and Plan agents are
 * not, and they can run commands.
 */
export function onAgentStarted(input: unknown, mainCheckout: string): string {
  noteStart(input, mainCheckout)
  return agentStartedOutput(input, readLawBook(mainCheckout))
}

// One of Claude Code's own small agents has an empty type, and is none of ours.
// What cannot be noted must not cost the agent its laws
function noteStart(input: unknown, mainCheckout: string): void {
  const agent = stringField(input, 'agent_id')
  if (!agent || !stringField(input, 'agent_type')) {
    return
  }
  try {
    saveAgentStart(mainCheckout, agent, new Date().toISOString())
  } catch (error) {
    process.stderr.write(`The start of a sub agent is not noted: ${toError(error).message}\n`)
  }
}
