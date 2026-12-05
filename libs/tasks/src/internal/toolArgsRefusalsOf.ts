import type { Task } from '../types/Task'

/** Why the tool arguments of a run cannot be given: to one task named, which takes them. None when there are none. */
export default function toolArgsRefusalsOf(named: readonly Task[], toolArgs: readonly string[]): string[] {
  if (toolArgs.length === 0) {
    return []
  }
  if (named.length !== 1) {
    return [`name one task to give tool arguments to: ${named.length} are named`]
  }
  return named[0].takesToolArgs ? [] : [`${named[0].name} starts no tool: it takes no tool arguments`]
}
