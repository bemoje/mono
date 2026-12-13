import type { RunGit } from '../git/runGit'
import type { ToolCall } from '../agents/agentActivity'
import fs from 'node:fs'
import { isObject } from '@bemoje/is/isObject'
import { activityInWorktree } from '../agents/agentActivity'
import { activityInMainCheckout } from '../agents/agentActivity'
import path from 'node:path'
import { readAgentActivity } from '../database/liveTable'
import { runGit } from '../git/runGit'
import { saveAgentActivityAndPrune } from '../database/liveTable'

/** The tools that write a file: `Read` names one too, and writes none. */
const FILE_WRITING_TOOLS: ReadonlySet<unknown> = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit'])

/** What the hook's input says of the tool call. Of a shell command only its description is kept, never the command. */
function toolCallOf(toolInput: Record<string, unknown>, input: Record<string, unknown>): ToolCall {
  const file = FILE_WRITING_TOOLS.has(input.tool_name)
    ? (toolInput.file_path ?? toolInput.notebook_path)
    : undefined
  const { description } = toolInput
  return {
    before: input.hook_event_name === 'PreToolUse',
    tool: typeof input.tool_name === 'string' ? input.tool_name : 'tool',
    ...(typeof file === 'string' && file ? { file } : {}),
    ...(typeof description === 'string' && description.trim() ? { description: description.trim() } : {}),
    ...(typeof toolInput.command === 'string' ? { shell: true } : {}),
  }
}

const isSamePath = (one: string, other: string) => {
  return path.resolve(one).toLowerCase() === path.resolve(other).toLowerCase()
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
 * The folder a shell command begins by going to (`cd <path> &&`, or `;`), a Git Bash path (`/c/Users`) read as the
 * Windows one. Evidence, not proof: the command may go elsewhere after.
 */
function folderCommandStartsIn(command: string): string | undefined {
  const match = /^\s*cd\s+(?:"([^"]+)"|'([^']+)'|([^\s"';&|]+))\s*(?:&&|;|\r?\n)/.exec(command)
  const folder = match?.[1] ?? match?.[2] ?? match?.[3]
  const drive = folder === undefined || process.platform !== 'win32' ? null : /^\/([a-z])(?=\/|$)/i.exec(folder)
  return drive ? `${drive[1]}:/${folder!.slice('/c/'.length)}` : folder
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
  const folder = call.file
    ? nearestExistingFolder(path.resolve(cwd, call.file))
    : typeof toolInput.command === 'string'
      ? folderCommandStartsIn(toolInput.command)
      : undefined
  const shown = folder === undefined ? undefined : checkoutContaining(path.resolve(cwd, folder), mainCheckout, run)
  if (shown && !isSamePath(shown, mainCheckout)) {
    return shown
  }
  if (seenIn !== undefined) {
    return seenIn
  }
  return isSamePath(cwd, mainCheckout)
    ? mainCheckout
    : (checkoutContaining(cwd, mainCheckout, run) ?? mainCheckout)
}

/**
 * The hook around a sub agent's tool calls (`PreToolUse` and `PostToolUse`, async: it never holds a call up): notes
 * what the agent is doing and which files it has changed, for the status page
 * (../agents/agentActivity.ts). The lead's own calls have no `agent_id` and are passed over. It records no event and
 * prints nothing.
 */
export function onAgentToolCall(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  if (!isObject(input) || typeof input.agent_id !== 'string' || !input.agent_id || typeof input.cwd !== 'string') {
    return ''
  }
  const agent = input.agent_id
  const toolInput = isObject(input.tool_input) ? input.tool_input : {}
  const call = toolCallOf(toolInput, input)
  const stored = readAgentActivity(mainCheckout, agent)
  const seenIn = stored?.worktree ? path.join(mainCheckout, stored.worktree) : undefined
  const worktree = checkoutOfToolCall({ cwd: input.cwd, toolInput }, call, { mainCheckout, seenIn, run })
  // An entry of another checkout is no start for this one
  const before = stored && isSamePath(path.join(mainCheckout, stored.worktree), worktree) ? stored : undefined
  const entry = isSamePath(worktree, mainCheckout)
    ? activityInMainCheckout(mainCheckout, { before, call }, { run })
    : activityInWorktree({ mainCheckout, worktree }, { before, call }, { run })
  saveAgentActivityAndPrune(mainCheckout, { agent, activity: entry })
  return ''
}
