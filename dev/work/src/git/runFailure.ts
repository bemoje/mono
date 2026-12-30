import { isObject } from '@bemoje/is/isObject'
import { toError } from '@bemoje/fn/toError'

/** The exit code a program failed with, from the error of its run; none of any other error. */
export function exitCodeOfFailure(error: unknown): number | undefined {
  return isObject(error) && typeof error.exitCode === 'number' ? error.exitCode : undefined
}

/** What a program that failed printed, its error output first; the message of an error that is of no such run. */
export function wordsOfFailure(error: unknown): string {
  const printed = isObject(error) ? [error.stderr, error.stdout] : []
  const words = printed.flatMap((text) => {
    return typeof text === 'string' && text.trim() ? [text.trim()] : []
  })
  return words.length > 0 ? words.join('\n') : toError(error).message
}
