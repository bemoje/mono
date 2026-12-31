import { toError } from '@bemoje/fn/toError'
import { getOS } from './getOS'
import { runProgram } from '@bemoje/run/runProgram'

/**
 * LINUX ONLY: Returns whether a program is installed on the system, as `which <name>` finds it.
 * Always returns false if the OS is not Linux.
 */
export async function isLinuxProgramInstalled(name: string): Promise<boolean> {
  if (getOS() !== 'linux') {
    return false
  }
  try {
    return !(await runProgram('which', [name], { stdio: 'ignore', reject: false })).failed
  } catch (error) {
    // The program that looks is itself not there, so it finds nothing
    const failure = toError(error)
    if (!failure.message.endsWith('is not found on the PATH.')) {
      throw failure
    }
    return false
  }
}
