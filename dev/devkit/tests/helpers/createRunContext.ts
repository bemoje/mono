import { Command } from '@bemoje/cli/Command'
import type { RunContext } from '@bemoje/cli/RunContext'

/** The context of a run of an empty command, with the args and options given: what a test gives an action, as its type. */
export function createRunContext<Ctx extends RunContext = RunContext>(input: {
  args?: readonly unknown[]
  opts?: object
  logger: object
}): Ctx {
  const { args = [], opts = {}, logger } = input
  // A test gives only the arguments, options and methods of the logger that the action reads
  return { path: [], name: 'test', argv: [], args, opts, cmd: new Command('test'), logger } as unknown as Ctx
}
