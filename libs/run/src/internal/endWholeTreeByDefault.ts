import type { Options } from 'execa'
import type { RunProgramOptions } from '../types/RunProgramOptions'
import platform from './platform'

/**
 * The options with which ending the child ends every process it started, unless the caller set `killDescendants:
 * false`.
 *
 * - On Windows, execa's `killDescendants` and `cleanup` are turned off: its taskkill is not hidden (a window opens
 *   where this process has no console), and on exit it is not waited for, so it dies with this process.
 *   `prepareToEndChildTree` does both, hidden.
 * - Elsewhere execa's `killDescendants`, which puts the child in a process group of its own, so where the caller did
 *   not set it only when Ctrl+C is this process's only (`'parent'`). `prepareToEndChildTree` ends the rest of the tree.
 */
export default function endWholeTreeByDefault<OptionsType extends Options>(
  options: OptionsType,
  ctrlC: NonNullable<RunProgramOptions['ctrlC']>
): OptionsType {
  if (!platform.isWindows()) {
    return { ...options, killDescendants: options.killDescendants ?? ctrlC === 'parent' }
  }
  return options.killDescendants === false ? options : { ...options, killDescendants: false, cleanup: false }
}
