import type { RunGit } from '../git/runGit'
import type { ToolCall } from '../status/statusLive'
import { isObject } from './hookAnswer'
import { liveEntry } from '../status/statusLive'
import { liveEntryInMainCheckout } from '../status/statusLive'
import path from 'node:path'
import { readLive } from '../status/statusLive'
import { runGit } from '../git/runGit'
import { writeLive } from '../status/statusLive'

/** What the hook's input says of the tool call. Of a shell command only its description is kept, never the command. */
function toolCallOf(input: Record<string, unknown>): ToolCall {
  const toolInput = isObject(input.tool_input) ? input.tool_input : {}
  const file = toolInput.file_path ?? toolInput.notebook_path
  const { description } = toolInput
  return {
    before: input.hook_event_name === 'PreToolUse',
    tool: typeof input.tool_name === 'string' ? input.tool_name : 'tool',
    ...(typeof file === 'string' && file ? { file } : {}),
    ...(typeof description === 'string' && description.trim() ? { description: description.trim() } : {}),
  }
}

/**
 * The hook around a sub agent's tool calls (`PreToolUse` and `PostToolUse`, async: it never holds a call up): notes
 * what the agent is doing, and in a worktree of its own which files it has changed, for the status page
 * (../status/statusLive.ts). The lead's own calls have no `agent_id` and are passed over. It records no event and
 * prints nothing.
 */
export function agentToolCall(input: unknown, main: string, run: RunGit = runGit): string {
  if (!isObject(input) || typeof input.agent_id !== 'string' || !input.agent_id || typeof input.cwd !== 'string') {
    return ''
  }
  const agent = input.agent_id
  const worktree = path.resolve(run(['rev-parse', '--show-toplevel'], input.cwd).trim())
  const isInMainCheckout = worktree.toLowerCase() === path.resolve(main).toLowerCase()
  const before = readLive(main, agent)
  const call = toolCallOf(input)
  const entry = isInMainCheckout
    ? liveEntryInMainCheckout(before, call)
    : liveEntry({ main, worktree }, before, call, { run })
  writeLive(main, agent, entry)
  return ''
}
