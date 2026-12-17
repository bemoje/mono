import { Command } from '@bemoje/cli/Command'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { RunContextAny } from '@bemoje/cli/RunContextAny'

/** The context of a run of an empty command, with the args and options given: what a test gives an action. */
export function createRunContext(input: {
  args?: readonly unknown[]
  opts?: object
  logger: object
}): RunContextAny {
  const { args = [], opts = {}, logger } = input
  return {
    path: [],
    name: 'test',
    argv: [],
    args,
    opts,
    cmd: new Command('test'),
    // A test gives only the methods that the action calls
    logger: logger as ConsoleLike,
  }
}
