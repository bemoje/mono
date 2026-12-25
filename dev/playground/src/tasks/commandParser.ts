/**
 * The adapter for a `Command` of the owner's `@bemoje/cli` (5.0.0), typed by its shape alone: the tool imports nothing
 * of the package and does not depend on it. What it relies on of a command: `parseArgv(commandLineArguments)` gives the
 * arguments, the options, the errors and the hooks that would run (`--help` and `-h` show as a hook named `help`) and
 * runs nothing; `renderHelp({ noColor })` gives the help text; `arguments` lists the positionals declared; and the
 * action set with `setAction` is called as `(arg1, ..., variadic, opts, context)`, which is P3's shape followed by a
 * context, so the task's arguments are the action's parameters without that context.
 */
import type { ParseOutcome } from './parser'
import type { PlainData } from './plainData'
import type { TaskArguments } from './plainData'
import type { TaskParser } from './parser'
import { findNonPlainValue } from './plainData'

/** A positional as a command declares it. */
export interface CliCommandArgument {
  readonly name: string
  readonly required?: boolean
  readonly variadic?: boolean
}

/** What the adapter needs of a command: the parts of `@bemoje/cli`'s `Command` it calls, under that package's names. */
export interface CliCommandShape {
  parseArgv(argv: string[]): {
    readonly args: readonly unknown[]
    readonly opts: object
    readonly errors?: readonly string[]
    readonly hooks: readonly { readonly name: PropertyKey }[]
  }
  renderHelp(config: { noColor?: boolean }): string
  readonly arguments: readonly CliCommandArgument[]
}

/** The parameters of the action a command takes (`setAction`). */
type ActionParameters<C> = C extends { setAction(fn: infer Action): unknown }
  ? Action extends (...taskArguments: infer Parameters) => unknown
    ? Parameters
    : never
  : never

/** A command's arguments as a task's: the action's parameters without the context that comes last. */
export type CliCommandArguments<C> =
  ActionParameters<C> extends [...infer Positionals extends PlainData[], infer Options extends PlainData, unknown]
    ? [...Positionals, Options]
    : never

/** A task's parser made from a `Command` of `@bemoje/cli`: its arguments' types are those of the command's action. */
export function cliCommandParser<C extends CliCommandShape>(command: C): TaskParser<CliCommandArguments<C>> {
  return {
    parse: (commandLineArguments) => parseWithCliCommand<CliCommandArguments<C>>(command, commandLineArguments),
    help: () => command.renderHelp({ noColor: true }),
  }
}

function parseWithCliCommand<A extends TaskArguments>(
  command: CliCommandShape,
  commandLineArguments: readonly string[]
): ParseOutcome<A> {
  const parsed = command.parseArgv([...commandLineArguments])
  if (parsed.hooks.some((hook) => hook.name === 'help')) {
    return { helpRequested: true }
  }
  if (parsed.errors?.length) {
    return { errorMessages: parsed.errors }
  }
  const actionArguments: unknown[] = [...parsed.args, parsed.opts]
  const problem = describeArgumentShapeMismatch(command.arguments, actionArguments)
  if (problem !== undefined) {
    return { errorMessages: [`the command gave arguments of another shape than it declares: ${problem}`] }
  }
  if (!isActionArguments<A>(command.arguments, actionArguments)) {
    return { errorMessages: ['the command gave arguments of another shape than it declares'] }
  }
  return { taskArguments: actionArguments }
}

/**
 * What in `actionArguments` does not fit the positionals declared and an options object of plain data, or undefined.
 */
function describeArgumentShapeMismatch(
  declared: readonly CliCommandArgument[],
  actionArguments: readonly unknown[]
): string | undefined {
  if (actionArguments.length !== declared.length + 1) {
    return `${actionArguments.length - 1} positionals for the ${declared.length} declared`
  }
  for (const [i, one] of declared.entries()) {
    const value = actionArguments[i]
    const fits = one.variadic
      ? Array.isArray(value) && value.every((item) => typeof item === 'string')
      : typeof value === 'string' || (!one.required && value === undefined)
    if (!fits) {
      return `<${one.name}> is ${JSON.stringify(value)}`
    }
  }
  const options = actionArguments[declared.length]
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    return 'the options are not an object'
  }
  return findNonPlainValue(options, 'the options')
}

/**
 * The parsed command-line arguments as the action's parameters. A command's types and its parse come from the same
 * declarations (each `addArgument` and `addOption` adds to both), and `describeArgumentShapeMismatch` has just checked
 * the shape those declarations give at run time: a string per positional (or undefined when it is optional), an array
 * of strings for a variadic one, an object of plain data last. This is the one place where the compiler takes the
 * command's word for the rest.
 */
function isActionArguments<A extends TaskArguments>(
  declared: readonly CliCommandArgument[],
  actionArguments: readonly unknown[]
): actionArguments is A {
  return describeArgumentShapeMismatch(declared, actionArguments) === undefined
}
