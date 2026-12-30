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
  } catch {
    return false
  }
}
