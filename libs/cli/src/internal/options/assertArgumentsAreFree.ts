import type { Argument } from '../../types/Argument'
import type { Option } from '../../types/Option'
import { isArgumentRoute } from './isArgumentRoute'

/**
 * Throws for an option that arguments are routed to where another one, or an argument, takes them: nothing tells which
 * of the two a word is for.
 */
export function assertArgumentsAreFree(
  option: Option,
  others: readonly Option[],
  args: readonly Argument[]
): void {
  if (!isArgumentRoute(option)) {
    return
  }
  const route = others.find(isArgumentRoute)
  if (route) {
    throw new Error(`Cannot add option ${option.flags}: arguments are already routed to ${route.flags}`)
  }
  const [argument] = args
  if (argument) {
    throw new Error(
      `Cannot add option ${option.flags}: arguments cannot be routed to it beside the argument ${argument.usage}`
    )
  }
}
