import type { Option } from '@bemoje/cli/Option'

/**
 * Gives the value that a config has for an option without a default: `false` for a flag, and an empty list for a list.
 * Any other option has none.
 */
export function valueWithoutDefault({ type, variadic }: Option): false | [] | undefined {
  if (type === 'boolean') {
    return false
  }
  return variadic ? [] : undefined
}
