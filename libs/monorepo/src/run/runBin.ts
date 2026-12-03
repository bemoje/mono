import type { ProgramResult } from '@bemoje/node/runProgram'
import type { RunProgramOptions } from '@bemoje/node/runProgram'
import { findPackageBin } from './findPackageBin'
import fs from 'fs-extra'
import { runNode } from '@bemoje/node/runNode'
import { runProgram } from '@bemoje/node/runProgram'
import upath from 'upath'

/** The options of `runBin`. */
export interface RunBinOptions extends RunProgramOptions {
  /** The bin of the package to run. Default: the one named as the package, without its scope. */
  bin?: string
}

/**
 * Runs the bin of an installed package (`findPackageBin`, from the folder it runs in up), as `runProgram` runs a
 * program. A bin that is a node script is run with the node that runs this process (`runNode`): no package manager and
 * no .cmd file is between, so it is the same with yarn, pnpm and npm, which each install it into a node_modules. A bin
 * that is not (a native executable, as some packages install) is started as the program itself.
 *
 * @throws {Error} If the package is not installed there, or has no such bin (rejects). A `ProgramError` when it fails
 * and `throwOnFailure` is set.
 */
export async function runBin(
  packageName: string,
  args: readonly string[] = [],
  options: RunBinOptions = {}
): Promise<ProgramResult> {
  const { bin, ...rest } = options
  const file = findPackageBin(packageName, bin, rest.cwd)
  return isNodeScript(file) ? await runNode(file, args, rest) : await runProgram(file, args, rest)
}

/** Whether a file is a node script: a JavaScript file by its extension, or one whose shebang names node. */
function isNodeScript(file: string): boolean {
  if (['.js', '.cjs', '.mjs'].includes(upath.extname(file).toLowerCase())) {
    return true
  }
  // The start of the file only: a native executable can be large
  const start = Buffer.alloc(256)
  const fd = fs.openSync(file, 'r')
  try {
    fs.readSync(fd, start, 0, start.length, 0)
  } finally {
    fs.closeSync(fd)
  }
  return /^#!.*\bnode(\s|$)/.test(start.toString('utf8').split(/\r?\n/)[0])
}
