import type { Option } from '@bemoje/cli/Option'

/** What an option without a default has when it is not given: a flag is off, a list empty, any other has no value. */
export function valueWithoutDefault({ type, variadic }: Option): false | [] | undefined {
  if (type === 'boolean') {
    return false
  }
  return variadic ? [] : undefined
}
