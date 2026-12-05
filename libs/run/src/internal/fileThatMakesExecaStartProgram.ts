import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { fileURLToPath } from 'node:url'
import findProgramOnPathOfChild from './findProgramOnPathOfChild'
import isProgramGivenAsPath from './isProgramGivenAsPath'
import path from 'node:path'

/**
 * The file that execa is handed for the program of a call: the file as it is, so that execa's `command` reads as
 * written (`git status`), or the program's full path where the system could start another file: for a name that a
 * program in cwd has, which Windows takes first (unless NoDefaultCurrentDirectoryInExePath is set), and elsewhere an
 * empty folder of the PATH names.
 *
 * @param program - The full path of the program, as findProgramOfCallOrThrow found it.
 */
export default function fileThatMakesExecaStartProgram(
  call: { file: string; options: Options | SyncOptions },
  program: string
): string {
  const { file, options } = call
  if (options.shell || options.node || isProgramGivenAsPath(file)) {
    return file
  }
  const cwd = options.cwd instanceof URL ? fileURLToPath(options.cwd) : (options.cwd ?? process.cwd())
  return findProgramOnPathOfChild(path.join(cwd, file), options) ? program : file
}
