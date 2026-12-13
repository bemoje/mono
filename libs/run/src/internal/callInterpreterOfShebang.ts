import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { callNode } from './callNode'
import { callPosixShell } from './callPosixShell'
import { findProgramOnPathOfChild } from './findProgramOnPathOfChild'
import { platform } from './platform'

/**
 * The execa call that runs a file by the interpreter its shebang names, with the shebang's arguments, then the file,
 * then `args`: node as a .js file is run, bash and sh on Windows by Git's, any other by its name on the PATH.
 *
 * @throws {Error} If the interpreter is not on the PATH.
 */
export function callInterpreterOfShebang<OptionsType extends Options | SyncOptions>(
  file: string,
  shebang: { interpreter: string; interpreterArguments: readonly string[] },
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType; orphansWhatItStarts?: boolean } {
  const { interpreter, interpreterArguments } = shebang
  if (interpreter === 'node') {
    return callNode(file, args, options, interpreterArguments)
  }
  if (platform.isWindows() && (interpreter === 'bash' || interpreter === 'sh')) {
    return callPosixShell(interpreter, { file, flags: interpreterArguments }, args, options)
  }
  if (!findProgramOnPathOfChild(interpreter, options)) {
    throw new Error(`The file ${file} names ${interpreter} in its shebang, and ${interpreter} is not on the PATH.`)
  }
  return { file: interpreter, fileArguments: [...interpreterArguments, file, ...args], options }
}
