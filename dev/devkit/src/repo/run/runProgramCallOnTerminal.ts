import type { ProgramCall } from '../packages/ProgramCall'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '../packages/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import type { RunResult } from '@bemoje/run/RunResult'

/** Runs a command of a package manager on the terminal of this process, and gives how it ended, failed or not. */
export async function runProgramCallOnTerminal(
  call: ProgramCall
): Promise<RunResult<{ stdio: 'inherit'; reject: false }>> {
  return await RUN_FUNCTION_OF_PACKAGE_MANAGER[call.packageManager](call.args, { stdio: 'inherit', reject: false })
}
