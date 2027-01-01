import type { Option } from '../../types/Option'

/** Whether the arguments that are no option nor the value of one are routed to the option: a list that asks for them */
export function isArgumentRoute(option: Option): boolean {
  return !!option.routeArgumentsHere && !!option.variadic
}
