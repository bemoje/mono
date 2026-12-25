import type { RunGit } from '../git/runGit'
import type { ToolCall } from '../agents/agentActivity'
import fs from 'node:fs'
import { isObject } from '@bemoje/is/isObject'
import { isSamePath } from '../isSamePath'
import { stringField } from './hookInput'
import { activityInWorktree } from '../agents/agentActivity'
import { activityInMainCheckout } from '../agents/agentActivity'
import path from 'node:path'
import { readAgentActivity } from '../database/liveTable'
import { runGit } from '../git/runGit'
import { saveAgentDid } from '../database/agentDidsTable'
import { saveAgentActivityAndPrune } from '../database/liveTable'

/** The tools that write a file: `Read` names one too, and writes none. */
const FILE_WRITING_TOOLS: ReadonlySet<unknown> = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit'])
/** A command that begins by going to a folder: `cd <path>`, the path in quotes or not, then `&&`, `;` or a new line. */
const CD_AT_START_PATTERN = /^\s*cd\s+(?:"([^"]+)"|'([^']+)'|([^\s"';&|]+))\s*(?:&&|;|\r?\n)/
/** The drive of a Git Bash path: `/c` of `/c/Users`. */
const GIT_BASH_DRIVE_PATTERN = /^\/([a-z])(?=\/|$)/i

/** What the hook's input says of the tool call. Of a shell command only its description is kept, never the command. */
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

/** The nearest folder of a file that is there: a file tool may write in a folder it makes. */
function nearestExistingFolder(file: string): string {
  let folder = path.dirname(file)
  while (!fs.existsSync(folder) && path.dirname(folder) !== folder) {
    folder = path.dirname(folder)
  }
  return folder
}

/**
 * The folder a shell command begins by going to (`cd <path> &&`, or `;`), on Windows a Git Bash path (`/c/Users`)
 * read as the Windows one. Evidence, not proof: the command may go elsewhere after.
 */
function folderCommandStartsIn(command: string): string | undefined {
  const target = cdTargetOf(command)
  return target === undefined || process.platform !== 'win32' ? target : windowsPathOfGitBashPath(target)
}

/** The path a command's first `cd` goes to, unquoted. */
function cdTargetOf(command: string): string | undefined {
  const match = CD_AT_START_PATTERN.exec(command)
  return match?.[1] ?? match?.[2] ?? match?.[3]
}

/** A Git Bash path (`/c/Users`) as Windows names it (`c:/Users`); any other path as it is. */
function windowsPathOfGitBashPath(folder: string): string {
  const drive = GIT_BASH_DRIVE_PATTERN.exec(folder)
  return drive ? `${drive[1]}:/${folder.slice(drive[0].length + 1)}` : folder
}

/** The checkout of this repository a folder is in: the main one or a worktree. None for another repository, or none. */
function checkoutContaining(folder: string, mainCheckout: string, run: RunGit): string | undefined {
  try {
    const said = run(['rev-parse', '--path-format=absolute', '--show-toplevel', '--git-common-dir'], folder)
    const [top = '', common = ''] = said.split('\n')
    return isSamePath(path.dirname(common.trim()), mainCheckout) ? path.resolve(top.trim()) : undefined
  } catch {
    return undefined
  }
}

/**
 * Where the agent works: the checkout of the file its file tool wrote, or of the folder its shell command begins by
 * going to; else the worktree it was seen in before; else the session's folder. The hook's `cwd` alone tells nothing
 * of a sub agent that goes to its worktree in its commands: it stays the session's, the main checkout. A worktree once
 * seen stays the agent's: what it writes in the main checkout besides (its papers in `.work/`) does not move it.
 *
 * @param context - `seenIn`: the worktree of the agent's last saved row, absolute; none for the main checkout or none.
 */
function checkoutOfToolCall(
  input: { readonly cwd: string; readonly toolInput: Record<string, unknown> },
  call: ToolCall,
  context: { readonly mainCheckout: string; readonly seenIn: string | undefined; readonly run: RunGit }
): string {
  const { cwd, toolInput } = input
  const { mainCheckout, seenIn, run } = context
  const folder = folderOfToolCall(call, toolInput, cwd)
  const foundCheckout =
    folder === undefined ? undefined : checkoutContaining(path.resolve(cwd, folder), mainCheckout, run)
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

/** The folder a tool call shows the agent in: of the file its file tool wrote, or the one its shell command goes to first. */
function folderOfToolCall(call: ToolCall, toolInput: Record<string, unknown>, cwd: string): string | undefined {
  if (call.file) {
    return nearestExistingFolder(path.resolve(cwd, call.file))
  }
  return typeof toolInput.command === 'string' ? folderCommandStartsIn(toolInput.command) : undefined
}

/**
 * The hook around a sub agent's tool calls (`PreToolUse` and `PostToolUse`, async: it never holds a call up): notes
 * what the agent is doing and which files it has changed, for the status page
 * (../agents/agentActivity.ts). The lead's own calls have no `agent_id` and are passed over. It records no event and
 * prints nothing.
 */
export function onAgentToolCall(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  const agent = stringField(input, 'agent_id')
  const cwd = stringField(input, 'cwd')
  if (!isObject(input) || !agent || cwd === undefined) {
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
  saveAgentActivityAndPrune(mainCheckout, { agent, activity })
  if (!call.isPreToolUse && activity.did) {
    saveAgentDid(mainCheckout, { agent, did: activity.did })
  }
  return ''
}
