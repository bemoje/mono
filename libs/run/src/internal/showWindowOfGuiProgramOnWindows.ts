import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { isGuiProgram } from './isGuiProgram'
import { platform } from './platform'

/**
 * The options with which a GUI program shows its window on Windows: `windowsHide: false`, unless the caller gave it.
 * With `windowsHide` node hides not only a console, but also the first window that the program shows. A program that
 * cmd.exe starts (a `.cmd` file, `shell`) is not hidden by it.
 *
 * @param program - The full path of the program that execa starts.
 */
export function showWindowOfGuiProgramOnWindows<OptionsType extends Options | SyncOptions>(
  program: string,
  options: OptionsType
): OptionsType {
  const isStartedByCmd = Boolean(options.shell) || !/\.(exe|com)$/i.test(program)
  return !platform.isWindows() || options.windowsHide !== undefined || isStartedByCmd || !isGuiProgram(program)
    ? options
    : { ...options, windowsHide: false }
}
