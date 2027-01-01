import type { Shell } from './Shell'
import fs from 'fs-extra'
import { isShell } from './Shell'

/**
 * The wrapper that runs this bfind: its shell, and the file it reads a command line from afterwards. None when the file
 * is gone: then the variables are left over in a program that an earlier bfind opened, as a terminal of an editor.
 */
export function runningWrapper(): { shell: Shell; filepath: string } | undefined {
  const { BFIND_COMMAND_FILE: filepath, BFIND_SHELL: shell } = process.env
  return filepath && isShell(shell) && fs.existsSync(filepath) ? { shell, filepath } : undefined
}
