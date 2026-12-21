import { toError } from '@bemoje/object/toError'
/**
 * What a prompt of inquirer answers, or undefined when it is cancelled with Ctrl+C: inquirer rejects with an
 * `ExitPromptError` then. Any other error is thrown on.
 */
export async function unlessCancelled<T>(answer: Promise<T>): Promise<T | undefined> {
  try {
    return await answer
  } catch (error) {
    if (error instanceof Error && error.name === 'ExitPromptError') {
      return undefined
    }
    throw toError(error)
  }
}
