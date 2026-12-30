import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { cwdOfChild } from './cwdOfChild'
import { findProgramOnPathOfChild } from './findProgramOnPathOfChild'
import { isProgramGivenAsPath } from './isProgramGivenAsPath'
import path from 'node:path'

/**
 * The file that execa is handed for the program of a call: the file as it is, so that the command execa reports reads
 * as written (`git status`), or the program's full path where the system could start another file: for a name that a
 * program in cwd has, which Windows takes first (unless `%NoDefaultCurrentDirectoryInExePath%` is set), and elsewhere
 * an empty directory of the PATH names.
 */
export function fileThatMakesExecaStartProgram(
  call: { file: string; options: Options | SyncOptions },
  /** Its full path, as it was found before the start. */
  program: string
): string {
  const { file, options } = call
  if (options.shell || options.node || isProgramGivenAsPath(file)) {
    return file
  }
  return findProgramOnPathOfChild(path.join(cwdOfChild(options), file), options) ? program : file
}
