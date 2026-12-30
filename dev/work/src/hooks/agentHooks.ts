import type { AgentOwner } from '../agents/agentHookEvents'
import type { RecordingContext } from '../commands/recordingContext'
import type { RunGit } from '../git/runGit'
import type { Task } from '../tasks/tasks'
import type { WrittenEvent } from '../events/writtenEvent'
import { agentStartedOutput } from './hookOutput'
import { appendEvents } from '../database/eventsTable'
import { briefOf } from '../agents/agentHookEvents'
import { closeWorkOrTask } from '../commands/closeCommands'
import { denyOutput } from './hookOutput'
import { descriptionOf } from '../agents/agentHookEvents'
import { dispatchedEventOf } from '../agents/agentHookEvents'
import { gatherStatus } from '../status/gatherStatus'
import { holdOf } from '../works/holds'
import { onHoldWords } from '../works/holds'
import { isObject } from '@bemoje/is/isObject'
import { joinedEventOf } from '../agents/agentHookEvents'
import { lastMessageOf } from '../agents/agentHookEvents'
import { openTask } from '../commands/taskCommands'
import { ownerNamedIn } from '../agents/agentHookEvents'
import { readEvents } from '../database/eventsTable'
import { readLawBook } from '../laws/lawBookFile'
import { refreshStatus } from '../status/statusFile'
import { reportedEventOf } from '../agents/agentHookEvents'
import { rewrittenInputOutput } from './hookOutput'
import { runGit } from '../git/runGit'
import { saveAgentText } from '../database/agentTextsTable'
import { stringField } from './hookInput'
import { subtaskOfRole } from '../works/subtaskOrder'
import { subtaskRefusal } from '../works/subtaskOrder'
import { tasksOf } from '../tasks/tasks'
import { titleSlug } from '../works/workNames'
import { toError } from '@bemoje/fn/toError'
import { worksOf } from '../works/works'

// For an agent whose description has no letter or digit to name the task by
const UNNAMED_AGENT_TITLE = 'An agent'

/**
 * The hook before a sub agent is started: refuses one of a held work or task, and a subtask out of order; else records
 * the dispatch of the open work or task the brief names, or opens a task for the agent and begins its brief with the
 * task's line. The agent has no ID yet.
 */
export function onAgentDispatched(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  const toolInput = isObject(input) ? input.tool_input : undefined
  const refusal = briefRefusalOf(toolInput, mainCheckout, run)
  if (refusal) {
    return denyOutput(refusal)
  }
  const call = stringField(input, 'tool_use_id')
  const named = ownerNamedIn(briefOf(toolInput) ?? '')
  if (named && isOpen(named, readEvents(mainCheckout))) {
    appendEvents(mainCheckout, [dispatchedEventOf(toolInput, named, call)])
    return ''
  }
  return openTaskForAgent({ toolInput: isObject(toolInput) ? toolInput : {}, call, named }, mainCheckout)
}

function isOpen(owner: AgentOwner, events: readonly WrittenEvent[]): boolean {
  const items = 'work' in owner ? worksOf(events) : tasksOf(events)
  const handle = handleOf(owner)
  return items.some((item) => {
    return item.handle === handle && !item.closed
  })
}

function handleOf(owner: AgentOwner): string {
  return 'work' in owner ? owner.work : owner.task
}

// Opens a task for an agent whose brief names no open work or task, titled by
// its description, with its dispatch in the same write; gives what lets the
// agent start with the task's line before its brief, and tells the lead. It
// fails open: on its own error the agent starts as it is, and stderr says so.
function openTaskForAgent(
  dispatch: { readonly toolInput: Record<string, unknown>; readonly call?: string; readonly named?: AgentOwner },
  mainCheckout: string
): string {
  const { toolInput, call } = dispatch
  try {
    const description = descriptionOf(toolInput)
    const context: RecordingContext = { mainCheckout, events: [], by: 'hook' }
    const task = openTask(context, {
      title: titleSlug(description) ? description : UNNAMED_AGENT_TITLE,
      alongside: (handle) => {
        return [dispatchedEventOf(toolInput, { task: handle }, call)]
      },
    })
    const updatedInput = { ...toolInput, prompt: `Task: ${task.handle}\n\n${briefOf(toolInput) ?? ''}` }
    return rewrittenInputOutput(updatedInput, taskOpenedNotice(task, dispatch.named))
  } catch (error) {
    process.stderr.write(`No task was opened for the agent, so it starts as it is: ${toError(error).message}\n`)
    return ''
  }
}

function taskOpenedNotice(task: Task, named: AgentOwner | undefined): string {
  const notOpen = named
    ? `The brief names ${handleOf(named)}, which is not open (yarn work find gives the open ones). `
    : ''
  return `${notOpen}The agent is of the task ${task.handle} (${task.title}), opened for it: its brief begins Task: ${task.handle}. It closes by itself when the agent reports and has made no commit; with a commit, close it: yarn work close ${task.handle}`
}

// Why the agent may not start: the work or task its brief names is held, or the
// subtask it names is out of order. It fails open: on its own error it lets the
// agent start, and says so on stderr.
function briefRefusalOf(toolInput: unknown, mainCheckout: string, run: RunGit): string | undefined {
  try {
    const named = ownerNamedIn(briefOf(toolInput) ?? '')
    return (
      named && (holdRefusalOf(named, mainCheckout) ?? subtaskRefusalOf(named, toolInput, { mainCheckout, run }))
    )
  } catch (error) {
    process.stderr.write(`The check of the brief of a sub agent failed, so it starts: ${toError(error).message}\n`)
    return undefined
  }
}

// None for a work or a task that is not held, or not open
function holdRefusalOf(named: AgentOwner, mainCheckout: string): string | undefined {
  const events = readEvents(mainCheckout)
  const handle = handleOf(named)
  const hold = isOpen(named, events) ? holdOf(events, handle) : undefined
  return hold && `${onHoldWords(handle, hold.until)}: no sub agent starts on it before`
}

// None for a brief that names no work, a role that is no subtask, or a work
// that is not open
function subtaskRefusalOf(
  named: AgentOwner,
  toolInput: unknown,
  where: { readonly mainCheckout: string; readonly run: RunGit }
): string | undefined {
  if (!('work' in named) || named.role === undefined) {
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
 * The hook after the call that starts a sub agent: records `agent-joined` when the response gives an ID, of the work or
 * task of its dispatch (by the call's ID), and keeps the brief. A foreground agent joins after its report: then it is
 * the join that closes the task the hook opened for it when it has no commit.
 */
export function onAgentJoined(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  if (!isObject(input)) {
    return ''
  }
  const call = {
    toolInput: input.tool_input,
    toolResponse: input.tool_response,
    id: stringField(input, 'tool_use_id'),
  }
  const events = readEvents(mainCheckout)
  const event = joinedEventOf(call, events)
  if (!event?.agent) {
    return ''
  }
  appendEvents(mainCheckout, [event])
  const brief = briefOf(call.toolInput)
  if (brief) {
    saveAgentText(mainCheckout, { agent: event.agent, kind: 'brief', text: brief })
  }
  const hasReported = events.some((other) => {
    return other.type === 'agent-reported' && other.agent === event.agent
  })
  if (hasReported && event.task !== undefined) {
    closeOpenedTaskWithNoCommit(mainCheckout, event.task, run)
    refreshStatusQuietly(mainCheckout, run)
  }
  return ''
}

/**
 * The hook at a sub agent's stop: records `agent-reported` with the first of the agent's last message, keeps the whole
 * message, closes the task the hook opened for it when it has no commit, and writes the status file.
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
  closeOpenedTaskWithNoCommit(mainCheckout, event.task, run)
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

// Closes the task as done when the dispatch hook opened it and it has no
// commit: its agent reported, and nothing of it is left to close by hand. On
// its own error it closes nothing, and says so on stderr.
function closeOpenedTaskWithNoCommit(mainCheckout: string, handle: string | undefined, run: RunGit): void {
  if (handle === undefined) {
    return
  }
  try {
    const status = gatherStatus(mainCheckout, { run, laws: [] }).tasks.find((one) => {
      return one.task.handle === handle
    })
    const isToClose =
      status && !status.task.closed && status.task.openedBy === 'hook' && status.commits.length === 0
    if (isToClose && status.closeRefusal === undefined) {
      const context: RecordingContext = { mainCheckout, events: readEvents(mainCheckout), by: 'hook' }
      closeWorkOrTask(context, { name: handle, outcome: 'done' })
    }
  } catch (error) {
    process.stderr.write(`The task ${handle} was not closed: ${toError(error).message}\n`)
  }
}

/**
 * The hook at a sub agent's start: gives every sub agent the laws as added context. A general-purpose sub agent is
 * given the project's instructions already; the Explore and Plan agents are not, and they can run commands.
 */
export function onAgentStarted(input: unknown, mainCheckout: string): string {
  return agentStartedOutput(input, readLawBook(mainCheckout))
}
