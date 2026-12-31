import { toError } from '@bemoje/fn/toError'

/**
 * What a step gives, or none where it fails, which is said on stderr: for a step that is made again later, and is not
 * worth failing what it is part of.
 */
export function bestEffort<T>(what: string, step: () => T): T | undefined {
  try {
    return step()
  } catch (error) {
    process.stderr.write(`${what} failed: ${toError(error).message}\n`)
    return undefined
  }
}
