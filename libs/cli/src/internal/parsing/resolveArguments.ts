import type { Argument } from '../../types/Argument'

/** Gives the value of each declared argument, in order: what was typed, or else its default, or else undefined. */
export function resolveArguments(args: readonly string[], declared: readonly Argument[]): unknown[] {
  return declared.map((arg, index) => {
    if (arg.variadic) {
      const remaining = args.slice(index)
      return remaining.length > 0 ? remaining : arg.defaultValue
    }
    return args[index] ?? arg.defaultValue
  })
}
