import type { ICommand } from '@bemoje/cli/ICommand'

/** Gives how many arguments the command can have. It is infinite when one of them takes a list. */
export function roomForArguments({ arguments: declared }: ICommand): number {
  const isEndless = declared.some(({ variadic }) => {
    return variadic
  })
  return isEndless ? Infinity : declared.length
}
