/**
 * The hooks around a sub agent: its dispatch, its ID, its report, and the laws it is given. Each
 * takes the hook's input as Claude Code gives it and the main checkout, and gives what the hook prints.
 */
import type { RunGit } from '../git/runGit'
import { additionalContextOutput } from './hookOutput'
import { denyOutput } from './hookOutput'
import { gatherStatus } from '../status/gatherStatus'
import { stepOfRole } from '../pieces/stepOrder'
import { stepRefusal } from '../pieces/stepOrder'
import { toError } from '@bemoje/object/toError'
import { workLineOf } from '../pieces/pieceNames'
import { agentStartedOutput } from './hookOutput'
import { appendEvents } from '../database/eventsTable'
import { briefOf } from '../agents/agentHookEvents'
import { dispatchOf } from '../agents/agentHookEvents'
import { isObject } from '@bemoje/is/isObject'
import { joinedEventOf } from '../agents/agentHookEvents'
import { saveAgentText } from '../database/agentTextsTable'
import { lastMessageOf } from '../agents/agentHookEvents'
import { refreshStatus } from '../status/statusFile'
import { piecesOf } from '../pieces/pieces'
import { readEvents } from '../database/eventsTable'
import { readLawBook } from '../laws/lawBookFile'
import { reportedEventOf } from '../agents/agentHookEvents'
import { runGit } from '../git/runGit'

/**
 * The `PreToolUse` hook on `Agent` (`Task` before): refuses a step of a piece that is out of order (`stepRefusalOf`),
 * else records `agent-dispatched`, and says to the lead when the brief names a piece of work that is not open. The
 * agent has no ID yet.
 */
export function onAgentDispatched(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  const toolInput = isObject(input) ? input.tool_input : undefined
  const refusal = stepRefusalOf(toolInput, mainCheckout, run)
  if (refusal) {
    return denyOutput(refusal)
  }
  const openHandles = piecesOf(readEvents(mainCheckout)).flatMap((piece) => {
    return piece.closed ? [] : [piece.handle]
  })
  const { event, say } = dispatchOf(toolInput, openHandles)
  appendEvents(mainCheckout, [event])
  return say ? additionalContextOutput('PreToolUse', say) : ''
}

/**
 * Why the agent's brief may not start the step its `Work:` line names (../pieces/stepOrder.ts); none for a brief with
 * no such line, a role that is no step, or a piece that is not open. It fails open: on its own error it lets the agent
 * start, and says so on stderr.
 */
function stepRefusalOf(toolInput: unknown, mainCheckout: string, run: RunGit): string | undefined {
  try {
    const named = workLineOf(briefOf(toolInput) ?? '')
    const step = named?.role === undefined ? undefined : stepOfRole(named.role)
    if (!named || !step) {
      return undefined
    }
    // No laws: they decide nothing of a piece's stage, and a broken law book does not stop this
    const status = gatherStatus(mainCheckout, { run, laws: [] }).pieces.find((one) => {
      return one.piece.handle === named.handle && !one.piece.closed
    })
    const model = isObject(toolInput) && typeof toolInput.model === 'string' ? toolInput.model : undefined
    const piece = status && {
      work: named.handle,
      stage: status.stage,
      ...(status.definition ? { definition: status.definition } : {}),
    }
    return piece && stepRefusal(step, model ? { model } : {}, piece)
  } catch (error) {
    process.stderr.write(`The check of the step of a sub agent failed, so it starts: ${toError(error).message}\n`)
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
