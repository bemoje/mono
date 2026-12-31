import type { RunGit } from '../git/runGit'
import { callOfAgent } from './callOfAgent'
import { denyOutput } from './hookOutput'
import { isInWorktreeOfNoWork } from './writeGuard'
import { isObject } from '@bemoje/is/isObject'
import { listWorktrees } from '../git/worktrees'
import path from 'node:path'
import { readEvents } from '../database/eventsTable'
import { saveAgentStep } from '../database/liveTable'
import { standingOfWriter } from './writeGuard'
import { stepChangeOf } from '../agents/agentSteps'
import { stringField } from './hookInput'
import { writeRefusal } from './writeGuard'

/**
 * The hook before a sub agent's file tool writes: refuses a write in the main checkout or the worktree of a work, but in
 * the worktree and the directory of its own work, and notes the step of a write it lets through. The lead's calls name
 * no agent and are not checked. It sees the file tools only: a shell command writes where it will.
 */
export async function onAgentWrite(
  input: unknown,
  mainCheckout: string,
  loadGit: () => Promise<RunGit> = loadRunGit
): Promise<string> {
  const agent = stringField(input, 'agent_id')
  const toolInput = isObject(input) ? input.tool_input : undefined
  const file = stringField(toolInput, 'file_path') ?? stringField(toolInput, 'notebook_path')
  if (!agent || !file) {
    return ''
  }
  const standing = standingOfWriter(readEvents(mainCheckout), { agent, call: callOfAgent(input, agent) })
  const written = path.resolve(stringField(input, 'cwd') ?? mainCheckout, file)
  const refusal = writeRefusal(written, standing, mainCheckout)
  if (refusal && !isInWorktreeOfNoWork(written, listWorktrees(mainCheckout, await loadGit()), mainCheckout)) {
    return denyOutput(refusal)
  }
  // Here, so that an allowed write starts no second process
  saveAgentStep(mainCheckout, agent, stepChangeOf(input, new Date().toISOString(), mainCheckout))
  return ''
}

// Loaded only for a write that is refused without it: it takes as long to load
// as all the rest
async function loadRunGit(): Promise<RunGit> {
  return (await import('../git/runGit')).runGit
}
