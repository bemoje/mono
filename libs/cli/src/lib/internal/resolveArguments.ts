import type { Argument } from '../../types/Argument'

/** The value of each argument, by its place: what is given for it, else its default, else undefined */
export function resolveArguments(positionals: readonly string[], args: readonly Argument[]): unknown[] {
  return args.map((arg, index) => {
    if (arg.variadic) {
      const remaining = positionals.slice(index)
      return remaining.length > 0 ? remaining : arg.defaultValue
    }
    return positionals[index] ?? arg.defaultValue
  })
}
