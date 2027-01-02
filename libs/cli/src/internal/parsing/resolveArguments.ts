import type { Argument } from '../../types/Argument'

/** The value of each argument, by its place: what is given for it, else its default, else undefined */
export function resolveArguments(args: readonly string[], declared: readonly Argument[]): unknown[] {
  return declared.map((arg, index) => {
    if (arg.variadic) {
      const remaining = args.slice(index)
      return remaining.length > 0 ? remaining : arg.defaultValue
    }
    return args[index] ?? arg.defaultValue
  })
}
