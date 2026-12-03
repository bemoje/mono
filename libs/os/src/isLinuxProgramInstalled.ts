import { getOS } from './getOS'
import { runProgram } from '@bemoje/node/runProgram'

/**
 * LINUX ONLY: Returns whether a program is installed on the system, as `which` finds it.
 * Always returns false of OS is not linux.
 * @param name - The name of the program to check for.
 */
export async function isLinuxProgramInstalled(name: string): Promise<boolean> {
  return getOS() === 'linux'
    ? await runProgram('which', [name], { stdio: 'ignore' }).then(
        (result) => result.exitCode === 0,
        () => false
      )
    : false
}
