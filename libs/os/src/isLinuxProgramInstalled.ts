import { getOS } from './getOS'
import { run } from '@bemoje/run/run'

/**
 * LINUX ONLY: Returns whether a program is installed on the system, as `which` finds it.
 * Always returns false of OS is not linux.
 * @param name - The name of the program to check for.
 */
export async function isLinuxProgramInstalled(name: string): Promise<boolean> {
  if (getOS() !== 'linux') {
    return false
  }
  try {
    return !(await run('which', [name], { stdio: 'ignore', reject: false })).failed
  } catch {
    return false
  }
}
