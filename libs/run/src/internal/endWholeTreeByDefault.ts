import type { Options } from 'execa'
import doesChildOwnTheTerminal from './doesChildOwnTheTerminal'
import platform from './platform'

/**
 * The options with which ending the child ends every process it started.
 *
 * - Elsewhere, execa's `killDescendants` where the caller did not set it, except for a child that owns the terminal:
 *   in a process group of its own it would get no Ctrl+C and no /dev/tty.
 * - On Windows, execa's `killDescendants` is left off (its taskkill is not hidden: a window opens where this process
 *   has no console) and its `cleanup` is turned off (its taskkill on exit is not waited for, so it dies with this
 *   process): `endChildTreeOnWindowsWhereExecaDoesNot` does both, hidden.
 */
export default function endWholeTreeByDefault<OptionsType extends Options>(
  options: OptionsType
): OptionsType & Pick<Options, 'cleanup' | 'killDescendants'> {
  return platform.isWindows()
    ? { ...options, cleanup: false }
    : { ...options, killDescendants: options.killDescendants ?? !doesChildOwnTheTerminal(options) }
}
