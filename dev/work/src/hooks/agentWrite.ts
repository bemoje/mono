import { denyOutput } from './hookOutput'
import { isObject } from '@bemoje/is/isObject'
import path from 'node:path'
import { readEvents } from '../database/eventsTable'
import { standingOfWriter } from './writeGuard'
import { stringField } from './hookInput'
import { writeRefusal } from './writeGuard'

/**
 * The hook before a sub agent's file tool writes: refuses a write inside the repository outside the worktree and the
 * directory of its work. The lead's calls name no agent and are not checked. It sees the file tools only: a shell
 * command writes where it will.
 */
export function onAgentWrite(input: unknown, mainCheckout: string): string {
  const agent = stringField(input, 'agent_id')
  const toolInput = isObject(input) ? input.tool_input : undefined
  const file = stringField(toolInput, 'file_path') ?? stringField(toolInput, 'notebook_path')
  if (!agent || !file) {
    return ''
  }
  const standing = standingOfWriter(readEvents(mainCheckout), agent)
  const written = path.resolve(stringField(input, 'cwd') ?? mainCheckout, file)
  const refusal = writeRefusal(written, standing, mainCheckout)
  return refusal ? denyOutput(refusal) : ''
}
