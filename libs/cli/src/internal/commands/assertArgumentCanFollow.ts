import type { Argument } from '../../types/Argument'

/**
 * Checks that an argument can come after the `previous` one.
 *
 * @throws When the `previous` argument takes a list, or when a required argument comes after one that may be left out
 * or has a default.
 */
export function assertArgumentCanFollow(argument: Argument, previous: Argument | undefined): void {
  const { usage, required } = argument
  if (previous?.variadic) {
    throw new Error(`Cannot add argument ${usage} after variadic argument ${previous.usage}`)
  }
  if (required && previous && !previous.required) {
    throw new Error(`Cannot add required argument ${usage} after optional argument ${previous.usage}`)
  }
  if (required && previous?.defaultValue) {
    throw new Error(
      `Cannot add required argument ${usage} after required argument with default value ${previous.usage}`
    )
  }
}
