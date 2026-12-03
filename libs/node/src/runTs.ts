import type { ProgramResult } from './types/ProgramResult'
import type { RunProgramOptions } from './types/RunProgramOptions'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { runProgram } from './runProgram'

/**
 * Runs a TypeScript (or JavaScript) file with the node that runs this process and tsx loaded (`node --import tsx`), as
 * `runProgram` does. tsx is the one installed where it runs (`cwd`) or in a folder above it, as node finds a package.
 *
 * @throws {Error} If tsx is not installed there (rejects).
 */
export async function runTs(
  file: string,
  args: readonly string[] = [],
  options: RunProgramOptions = {}
): Promise<ProgramResult> {
  const cwd = path.resolve(options.cwd ?? process.cwd())
  let tsx: string
  try {
    tsx = createRequire(path.join(cwd, 'package.json')).resolve('tsx')
  } catch (error) {
    throw new Error(`runTs needs the package tsx, which is not installed in ${cwd} or a folder above it.`, {
      cause: error,
    })
  }
  return await runProgram(process.execPath, ['--import', pathToFileURL(tsx).href, file, ...args], options)
}
