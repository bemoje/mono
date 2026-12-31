import { isGitFailure } from '../git/isGitFailure'
import { toError } from '@bemoje/fn/toError'
import type { RunGit } from '../git/runGit'
import { additionalContextOutput } from './hookOutput'
import fs from 'node:fs'
import { isObject } from '@bemoje/is/isObject'
import { isSamePath } from '../isSamePath'
import { stringField } from './hookInput'
import { isLongSleep } from '../agents/shellCommands'
import path from 'node:path'
import { readAgentActivity } from '../database/liveTable'
import { runGit } from '../git/runGit'
import { saveAgentActivityAndPrune } from '../database/liveTable'
import { saveAgentStep } from '../database/liveTable'
import { stepChangeOf } from '../agents/agentSteps'

// A tool that only reads a file names one too, and writes none
const FILE_WRITING_TOOLS: ReadonlySet<unknown> = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit'])
// The calls that say where an agent works; of others, only its step is kept
const PLACING_TOOLS: ReadonlySet<unknown> = new Set([...FILE_WRITING_TOOLS, 'Bash', 'PowerShell'])
const SLEEP_ADVICE =
  'This command sleeps more than 30 seconds. To wait for a gate, an agent, an answer or a landing, use yarn work wait <gate|agent|answer|landed> <name>: it returns the moment it happens.'
// A command that begins by going to a directory: `cd <path>`, the path in
// quotes or not, then `&&`, `;` or a new line
const CD_AT_START_PATTERN = /^\s*cd\s+(?:"([^"]+)"|'([^']+)'|([^\s"';&|]+))\s*(?:&&|;|\r?\n)/
// Such as `/c` of `/c/Users`, as Git Bash writes a drive
const GIT_BASH_DRIVE_PATTERN = /^\/([a-z])(?=\/|$)/i

/**
 * The hook before and after a sub agent's tool calls: notes the step that runs now and the worktree the agent works in,
 * for the status and the site. The lead's own calls name no agent and are passed over. It records no event. It is async,
 * so that it never holds a call up, but before a command that may sleep long, which it prints the advice to wait for:
 * that only reaches the agent from a hook it waits for.
 */
export function onAgentToolCall(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  const agent = stringField(input, 'agent_id')
  const cwd = stringField(input, 'cwd')
  if (!isObject(input) || !agent || cwd === undefined) {
    return ''
  }
  // Before git is asked: the order of the hooks' times is what tells a late one
  const at = new Date().toISOString()
  if (!PLACING_TOOLS.has(input.tool_name)) {
    saveAgentStep(mainCheckout, agent, stepChangeOf(input, at, mainCheckout))
    return ''
  }
  const toolInput = isObject(input.tool_input) ? input.tool_input : {}
  const file = writtenFileOf(toolInput, input.tool_name)
  const savedActivity = readAgentActivity(mainCheckout, agent)
  const seenIn = savedActivity?.worktree ? path.join(mainCheckout, savedActivity.worktree) : undefined
  const checkout = checkoutOfToolCall({ cwd, toolInput, file }, { mainCheckout, seenIn, run })
  const activity = { at, worktree: path.relative(mainCheckout, checkout).replaceAll('\\', '/') }
  const change = stepChangeOf(input, at, mainCheckout)
  saveAgentActivityAndPrune(mainCheckout, { agent, activity, change })
  const isSleeping =
    input.hook_event_name === 'PreToolUse' &&
    typeof toolInput.command === 'string' &&
    isLongSleep(toolInput.command)
  return isSleeping ? additionalContextOutput('PreToolUse', SLEEP_ADVICE) : ''
}

// The file a file tool writes, absolute or from the directory it runs in
function writtenFileOf(toolInput: Readonly<Record<string, unknown>>, tool: unknown): string | undefined {
  const file = FILE_WRITING_TOOLS.has(tool) ? (toolInput.file_path ?? toolInput.notebook_path) : undefined
  return typeof file === 'string' && file ? file : undefined
}

// Where the agent works: the checkout of the file its file tool wrote, or of
// the directory its shell command begins by going to; else the worktree it was
// seen in before; else the session's directory. The directory the hook says it
// runs in tells nothing of a sub agent that goes to its worktree in its
// commands: it stays the session's, the main checkout. A worktree once seen
// stays the agent's: what it writes in the main checkout besides (its papers)
// does not move it.
function checkoutOfToolCall(
  input: { readonly cwd: string; readonly toolInput: Record<string, unknown>; readonly file: string | undefined },
  context: {
    readonly mainCheckout: string
    // The worktree of the agent's last saved row, absolute; unset for the main
    // checkout or no row.
    readonly seenIn: string | undefined
    readonly run: RunGit
  }
): string {
  const { cwd } = input
  const { mainCheckout, seenIn, run } = context
  const directory = directoryOfToolCall(input)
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

function directoryOfToolCall({
  cwd,
  toolInput,
  file,
}: {
  readonly cwd: string
  readonly toolInput: Record<string, unknown>
  readonly file: string | undefined
}): string | undefined {
  if (file) {
    return nearestExistingDirectory(path.resolve(cwd, file))
  }
  return typeof toolInput.command === 'string' ? directoryCommandStartsIn(toolInput.command) : undefined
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
  } catch (error) {
    if (!isGitFailure(error)) {
      throw toError(error)
    }
    return undefined
  }
}
