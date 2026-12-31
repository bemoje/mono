import type { RunGit } from '../git/runGit'
import type { ToolCall } from '../agents/agentActivity'
import { additionalContextOutput } from './hookOutput'
import fs from 'node:fs'
import { isObject } from '@bemoje/is/isObject'
import { isSamePath } from '../isSamePath'
import { stringField } from './hookInput'
import { activityInWorktree } from '../agents/agentActivity'
import { activityInMainCheckout } from '../agents/agentActivity'
import { isLongSleep } from '../agents/shellCommands'
import path from 'node:path'
import { readAgentActivity } from '../database/liveTable'
import { runGit } from '../git/runGit'
import { saveAgentDid } from '../database/agentDidsTable'
import { saveAgentActivityAndPrune } from '../database/liveTable'
import { saveAgentStep } from '../database/liveTable'
import { stepChangeOf } from '../agents/agentSteps'

// A tool that only reads a file names one too, and writes none
const FILE_WRITING_TOOLS: ReadonlySet<unknown> = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit'])
// The calls that say what an agent changed or ran; of others, only its step
const ACTIVITY_TOOLS: ReadonlySet<unknown> = new Set([...FILE_WRITING_TOOLS, 'Bash', 'PowerShell'])
const SLEEP_ADVICE =
  'This command sleeps more than 30 seconds. To wait for a gate, an agent, an answer or a landing, use yarn work wait <gate|agent|answer|landed> <name>: it returns the moment it happens.'
// A command that begins by going to a directory: `cd <path>`, the path in
// quotes or not, then `&&`, `;` or a new line
const CD_AT_START_PATTERN = /^\s*cd\s+(?:"([^"]+)"|'([^']+)'|([^\s"';&|]+))\s*(?:&&|;|\r?\n)/
// Such as `/c` of `/c/Users`, as Git Bash writes a drive
const GIT_BASH_DRIVE_PATTERN = /^\/([a-z])(?=\/|$)/i

// Of a shell command only its description is kept, never the command
function toolCallOf(toolInput: Record<string, unknown>, input: Record<string, unknown>): ToolCall {
  const file = FILE_WRITING_TOOLS.has(input.tool_name)
    ? (toolInput.file_path ?? toolInput.notebook_path)
    : undefined
  const { description } = toolInput
  return {
    isPreToolUse: input.hook_event_name === 'PreToolUse',
    tool: stringField(input, 'tool_name') ?? 'tool',
    ...(typeof file === 'string' && file ? { file } : {}),
    ...(typeof description === 'string' && description.trim() ? { description: description.trim() } : {}),
    ...(typeof toolInput.command === 'string' ? { shell: true } : {}),
  }
}

// A file tool may write in a directory it makes
function nearestExistingDirectory(file: string): string {
  let directory = path.dirname(file)
  while (!fs.existsSync(directory) && path.dirname(directory) !== directory) {
    directory = path.dirname(directory)
  }
  return directory
}

// On Windows a Git Bash path is read as the Windows one. Evidence, not proof:
// the command may go elsewhere after.
function directoryCommandStartsIn(command: string): string | undefined {
  const target = cdTargetOf(command)
  return target === undefined || process.platform !== 'win32' ? target : windowsPathOfGitBashPath(target)
}

function cdTargetOf(command: string): string | undefined {
  const match = CD_AT_START_PATTERN.exec(command)
  return match?.[1] ?? match?.[2] ?? match?.[3]
}

// A Git Bash path as Windows names it; any other path as it is
function windowsPathOfGitBashPath(directory: string): string {
  const drive = GIT_BASH_DRIVE_PATTERN.exec(directory)
  return drive ? `${drive[1]}:/${directory.slice(drive[0].length + 1)}` : directory
}

// The main checkout or a worktree of this repository; none for another
// repository, or none at all
function checkoutContaining(directory: string, mainCheckout: string, run: RunGit): string | undefined {
  try {
    const said = run(['rev-parse', '--path-format=absolute', '--show-toplevel', '--git-common-dir'], directory)
    const [top = '', common = ''] = said.split('\n')
    return isSamePath(path.dirname(common.trim()), mainCheckout) ? path.resolve(top.trim()) : undefined
  } catch {
    return undefined
  }
}

// Where the agent works: the checkout of the file its file tool wrote, or of
// the directory its shell command begins by going to; else the worktree it was
// seen in before; else the session's directory. The directory the hook says it
// runs in tells nothing of a sub agent that goes to its worktree in its
// commands: it stays the session's, the main checkout. A worktree once seen
// stays the agent's: what it writes in the main checkout besides (its papers)
// does not move it.
function checkoutOfToolCall(
  input: { readonly cwd: string; readonly toolInput: Record<string, unknown> },
  call: ToolCall,
  context: {
    readonly mainCheckout: string
    // The worktree of the agent's last saved row, absolute; unset for the main
    // checkout or no row.
    readonly seenIn: string | undefined
    readonly run: RunGit
  }
): string {
  const { cwd, toolInput } = input
  const { mainCheckout, seenIn, run } = context
  const directory = directoryOfToolCall(call, toolInput, cwd)
  const foundCheckout =
    directory === undefined ? undefined : checkoutContaining(path.resolve(cwd, directory), mainCheckout, run)
  if (foundCheckout && !isSamePath(foundCheckout, mainCheckout)) {
    return foundCheckout
  }
  if (seenIn !== undefined) {
    return seenIn
  }
  return isSamePath(cwd, mainCheckout)
    ? mainCheckout
    : (checkoutContaining(cwd, mainCheckout, run) ?? mainCheckout)
}

function directoryOfToolCall(call: ToolCall, toolInput: Record<string, unknown>, cwd: string): string | undefined {
  if (call.file) {
    return nearestExistingDirectory(path.resolve(cwd, call.file))
  }
  return typeof toolInput.command === 'string' ? directoryCommandStartsIn(toolInput.command) : undefined
}

/**
 * The hook before and after a sub agent's tool calls: notes the step that runs now, what the agent is doing and which
 * files it has changed, for the status and the site. The lead's own calls name no agent and are passed over. It records
 * no event. It is async, so that it never holds a call up, but before a command that may sleep long, which it prints
 * the advice to wait for: that only reaches the agent from a hook it waits for.
 */
export function onAgentToolCall(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  const agent = stringField(input, 'agent_id')
  const cwd = stringField(input, 'cwd')
  if (!isObject(input) || !agent || cwd === undefined) {
    return ''
  }
  // Before git is asked: the order of the hooks' times is what tells a late one
  const at = new Date().toISOString()
  if (!ACTIVITY_TOOLS.has(input.tool_name)) {
    saveAgentStep(mainCheckout, agent, stepChangeOf(input, at, mainCheckout))
    return ''
  }
  const toolInput = isObject(input.tool_input) ? input.tool_input : {}
  const call = toolCallOf(toolInput, input)
  const savedActivity = readAgentActivity(mainCheckout, agent)
  const seenIn = savedActivity?.worktree ? path.join(mainCheckout, savedActivity.worktree) : undefined
  const checkout = checkoutOfToolCall({ cwd, toolInput }, call, { mainCheckout, seenIn, run })
  // A row of another checkout is no start for this one
  const isOfThisCheckout = savedActivity && isSamePath(path.join(mainCheckout, savedActivity.worktree), checkout)
  const previousActivity = isOfThisCheckout ? savedActivity : undefined
  const activity = isSamePath(checkout, mainCheckout)
    ? activityInMainCheckout(mainCheckout, { previous: previousActivity, call }, { run })
    : activityInWorktree({ mainCheckout, worktree: checkout }, { previous: previousActivity, call }, { run })
  const change = stepChangeOf(input, at, mainCheckout)
  saveAgentActivityAndPrune(mainCheckout, { agent, activity, change })
  if (!call.isPreToolUse && activity.did) {
    saveAgentDid(mainCheckout, { agent, did: activity.did })
  }
  const isSleeping = call.isPreToolUse && typeof toolInput.command === 'string' && isLongSleep(toolInput.command)
  return isSleeping ? additionalContextOutput('PreToolUse', SLEEP_ADVICE) : ''
}
