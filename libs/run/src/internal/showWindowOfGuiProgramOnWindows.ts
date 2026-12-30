import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { isGuiProgram } from './isGuiProgram'
import { platform } from './platform'

/**
 * The options with which a GUI program shows its window on Windows: `windowsHide: false`, unless the caller gave it.
 * A hidden child of node hides not only a console, but also the first window that the program shows. A program that
 * cmd.exe starts (a `.cmd` file, or with a shell) is not hidden by it.
 */
export function showWindowOfGuiProgramOnWindows<OptionsType extends Options | SyncOptions>(
  /** Its full path: the one execa starts. */
  program: string,
  options: OptionsType
): OptionsType {
  const isStartedByCmd = Boolean(options.shell) || !/\.(exe|com)$/i.test(program)
  return !platform.isWindows() || options.windowsHide !== undefined || isStartedByCmd || !isGuiProgram(program)
    ? options
    : { ...options, windowsHide: false }
}
