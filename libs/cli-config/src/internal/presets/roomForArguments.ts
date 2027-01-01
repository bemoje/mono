import type { ICommand } from '@bemoje/cli/ICommand'

/** How many words the command takes as arguments: without end where one of them is a list. */
export function roomForArguments({ arguments: taken }: ICommand): number {
  const isEndless = taken.some(({ variadic }) => {
    return variadic
  })
  return isEndless ? Infinity : taken.length
}
