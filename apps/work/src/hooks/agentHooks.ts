/**
 * The hooks around a sub agent: its dispatch, its ID, its report, and the laws it is given. Each
 * takes the hook's input as Claude Code gives it and the main checkout, and gives what the hook prints.
 */
import type { RunGit } from '../git/runGit'
import { additionalContextOutput } from './hookOutput'
import { denyOutput } from './hookOutput'
import { gatherStatus } from '../status/gatherStatus'
import { subtaskOfRole } from '../works/subtaskOrder'
import { subtaskRefusal } from '../works/subtaskOrder'
import { toError } from '@bemoje/object/toError'
import { workLineOf } from '../works/workNames'
import { agentStartedOutput } from './hookOutput'
import { appendEvents } from '../database/eventsTable'
import { briefOf } from '../agents/agentHookEvents'
import { dispatchOf } from '../agents/agentHookEvents'
import { isObject } from '@bemoje/is/isObject'
import { joinedEventOf } from '../agents/agentHookEvents'
import { saveAgentText } from '../database/agentTextsTable'
import { lastMessageOf } from '../agents/agentHookEvents'
import { refreshStatus } from '../status/statusFile'
import { worksOf } from '../works/works'
import { readEvents } from '../database/eventsTable'
import { readLawBook } from '../laws/lawBookFile'
import { reportedEventOf } from '../agents/agentHookEvents'
import { runGit } from '../git/runGit'

/**
 * The `PreToolUse` hook on `Agent` (`Task` before): refuses a subtask of a work that is out of order (`subtaskRefusalOf`),
 * else records `agent-dispatched`, and says to the lead when the brief names a work that is not open. The
 * agent has no ID yet.
 */
export function onAgentDispatched(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  const toolInput = isObject(input) ? input.tool_input : undefined
  const refusal = subtaskRefusalOf(toolInput, mainCheckout, run)
  if (refusal) {
    return denyOutput(refusal)
  }
  const openHandles = worksOf(readEvents(mainCheckout)).flatMap((work) => {
    return work.closed ? [] : [work.handle]
  })
  const { event, say } = dispatchOf(toolInput, openHandles)
  appendEvents(mainCheckout, [event])
  return say ? additionalContextOutput('PreToolUse', say) : ''
}

/**
 * Why the agent's brief may not start the subtask its `Work:` line names (../works/subtaskOrder.ts); none for a brief with
 * no such line, a role that is no subtask, or a work that is not open. It fails open: on its own error it lets the agent
 * start, and says so on stderr.
 */
function subtaskRefusalOf(toolInput: unknown, mainCheckout: string, run: RunGit): string | undefined {
  try {
    const named = workLineOf(briefOf(toolInput) ?? '')
    const subtask = named?.role === undefined ? undefined : subtaskOfRole(named.role)
    if (!named || !subtask) {
      return undefined
    }
    // No laws: they decide nothing of a work's stage, and a broken law book does not stop this
    const status = gatherStatus(mainCheckout, { run, laws: [] }).works.find((one) => {
      return one.work.handle === named.handle && !one.work.closed
    })
    const model = isObject(toolInput) && typeof toolInput.model === 'string' ? toolInput.model : undefined
    const work = status && {
      handle: named.handle,
      stage: status.stage,
      ...(status.definition ? { definition: status.definition } : {}),
    }
    return work && subtaskRefusal(subtask, model ? { model } : {}, work)
  } catch (error) {
    process.stderr.write(
      `The check of the subtask of a sub agent failed, so it starts: ${toError(error).message}\n`
    )
    return undefined
  }
}

/** The `PostToolUse` hook on `Agent`: records `agent-joined` when the response gives an ID, and keeps the brief. */
export function onAgentJoined(input: unknown, mainCheckout: string): string {
  if (!isObject(input)) {
    return ''
  }
  const { tool_input: toolInput, tool_response: toolResponse } = input
  const event = joinedEventOf(toolInput, toolResponse)
  if (!event?.agent) {
    return ''
  }
  appendEvents(mainCheckout, [event])
  const brief = briefOf(toolInput)
  if (brief) {
    saveAgentText(mainCheckout, { agent: event.agent, kind: 'brief', text: brief })
  }
  return ''
}

/**
 * The `SubagentStop` hook: records `agent-reported` with the first of the agent's last message, keeps the whole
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
  try {
    refreshStatus(mainCheckout, run)
  } catch {
    // Made again by the next command or hook
  }
  return ''
}

/**
 * The `SubagentStart` hook: gives every sub agent the laws as added context. A general-purpose sub agent is given
 * CLAUDE.md already; the Explore and Plan agents are not, and they can run commands.
 */
export function onAgentStarted(input: unknown, mainCheckout: string): string {
  return agentStartedOutput(input, readLawBook(mainCheckout))
}
