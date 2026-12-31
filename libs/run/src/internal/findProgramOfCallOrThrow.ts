import { ProgramNotFoundError } from '../ProgramNotFoundError'
import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { findProgramOnPathOfChild } from './findProgramOnPathOfChild'
import { isProgramGivenAsPath } from './isProgramGivenAsPath'

/**
 * The full path of the program that execa starts for a call; under a shell, which finds it itself, the file as it
 * is. A program that is not there is an error before the start, the same on every system: on Windows execa would
 * start cmd.exe for it, which fails with exit code 1, as a program that ran could.
 *
 * @throws If the program is not found.
 */
export function findProgramOfCallOrThrow(call: { file: string; options: Options | SyncOptions }): string {
  const { file, options } = call
  if (options.shell) {
    return file
  }
  if (options.node) {
    return String(options.nodePath ?? process.execPath)
  }
  const program = findProgramOnPathOfChild(file, options)
  if (!program) {
    throw new ProgramNotFoundError(
      isProgramGivenAsPath(file)
        ? `The program ${file} is not found.`
        : `The program ${file} is not found on the PATH.`
    )
  }
  return program
}
