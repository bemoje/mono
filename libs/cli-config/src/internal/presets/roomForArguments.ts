import type { ICommand } from '@bemoje/cli/ICommand'

/** How many words the command takes as arguments: without end where one of them is a list. */
export function roomForArguments({ arguments: declared }: ICommand): number {
  const isEndless = declared.some(({ variadic }) => {
    return variadic
  })
  return isEndless ? Infinity : declared.length
}
