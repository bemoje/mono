import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import fs from 'node:fs'
import path from 'node:path'
import platform from './platform'
import valueOfVariableInEnvironmentOfChild from './valueOfVariableInEnvironmentOfChild'

/**
 * Whether the system starts a file itself: on Windows one whose extension is one of the PATHEXT of the child's
 * environment (cmd.exe's own where it has none), elsewhere one with the exec bit.
 */
export default function canSystemStartFileItself(file: string, options: Options | SyncOptions): boolean {
  if (platform.isWindows()) {
    const pathExt = valueOfVariableInEnvironmentOfChild('PATHEXT', options) ?? '.COM;.EXE;.BAT;.CMD'
    const extension = path.extname(file).toUpperCase()
    return extension !== '' && pathExt.toUpperCase().split(';').includes(extension)
  }
  try {
    fs.accessSync(file, fs.constants.X_OK)
    return true
  } catch {
    return false
  }
}
