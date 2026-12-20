import { toError } from '@bemoje/object/toError'

/** Whether the process of `pid` is alive: signal 0 is sent to it, which only looks; one of another user is alive too. */
export function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : undefined
    if (code === 'EPERM') {
      return true
    }
    if (code === 'ESRCH') {
      return false
    }
    throw toError(error)
  }
}
