import { ProgramNotFoundError } from '@bemoje/run/ProgramNotFoundError'
import { getOS } from './getOS'
import { runProgram } from '@bemoje/run/runProgram'
import { toError } from '@bemoje/fn/toError'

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
    if (!(error instanceof ProgramNotFoundError)) {
      throw toError(error)
    }
    return false
  }
}
