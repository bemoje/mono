import vm from 'node:vm'
import { toError } from '@bemoje/fn/toError'

// The code of what node:vm throws on a timeout
const TIMEOUT_CODE = 'ERR_SCRIPT_EXECUTION_TIMEOUT'

const context = vm.createContext({ run: undefined as (() => void) | undefined })
const script = new vm.Script('run()')

/**
 * Runs a function that does not wait for anything, for at most `ms` milliseconds: whether it ended by itself. One
 * that did not is stopped where it is, also in the middle of a regex, and what it wrote until then stays. node:vm
 * does the stopping, and makes a thread for each call: call it for many steps at once, not for each.
 */
export function runWithTimeLimit(run: () => void, ms: number): boolean {
  context.run = run
  try {
    script.runInContext(context, { timeout: ms })
    return true
  } catch (error) {
    if (codeOf(error) === TIMEOUT_CODE) {
      return false
    }
    throw toError(error)
  }
}

// Not by `instanceof`: the error may be of another realm than this code, as in
// a test
function codeOf(error: unknown): unknown {
  return typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined
}
