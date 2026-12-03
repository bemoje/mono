import type { ProgramResult } from './types/ProgramResult'
import type { RunProgramOptions } from './types/RunProgramOptions'
import { runProgram } from './runProgram'

/**
 * Runs a JavaScript file with the node that runs this process, as `runProgram` does: node picks the kind of module by
 * the file (`.mjs`, `.cjs`, or `.js` by the nearest package.json), also a bin file of a package that has no extension.
 */
export function runNode(
  file: string,
  args: readonly string[] = [],
  options: RunProgramOptions = {}
): Promise<ProgramResult> {
  return runProgram(process.execPath, [file, ...args], options)
}
