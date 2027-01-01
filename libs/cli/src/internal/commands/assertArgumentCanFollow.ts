import type { Argument } from '../../types/Argument'

/** Throws for an argument that cannot come after the one before it. */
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
