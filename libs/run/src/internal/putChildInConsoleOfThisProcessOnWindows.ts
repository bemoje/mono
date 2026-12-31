import type { Options } from 'execa'
import type { RunProgramOptions } from '../types/RunProgramOptions'
import type { SyncOptions } from 'execa'
import { doesChildShareConsoleOnWindows } from './doesChildShareConsoleOnWindows'
import fs from 'node:fs'
import { platform } from './platform'

const NAMES = ['stdin', 'stdout', 'stderr'] as const
let handleOfNul: number | undefined

/**
 * The options with which a hidden child on Windows is in the console of this process, so that Ctrl+C of the terminal
 * reaches it, where the child is asked to get it (`'child'`, `'both'`) or `isPutWhateverCtrlCAsks` says: by a handle
 * of NUL, opened once, that it inherits after the stdio entries given. Node gives a console of its own only to a
 * hidden child that inherits no handle. No window opens, also where this process has no console. execa takes no stdio
 * with stdin, stdout or stderr, so those go into it. A detached child is left as it is.
 */
export function putChildInConsoleOfThisProcessOnWindows<OptionsType extends Options | SyncOptions>(
  options: OptionsType,
  asked: RunProgramOptions['ctrlC'],
  { isPutWhateverCtrlCAsks }: { isPutWhateverCtrlCAsks: boolean }
): OptionsType {
  if (
    !platform.isWindows() ||
    !(isPutWhateverCtrlCAsks || asked === 'child' || asked === 'both') ||
    ('detached' in options && options.detached) ||
    doesChildShareConsoleOnWindows(options)
  ) {
    return options
  }
  handleOfNul ??= fs.openSync('\\\\.\\NUL', 'r')
  const { stdio } = options
  const given: readonly unknown[] =
    stdio === undefined
      ? NAMES.map((name) => {
          return options[name]
        })
      : typeof stdio === 'string'
        ? [stdio, stdio, stdio]
        : stdio
  // As a record: the rest of the union of execa's options is too complex for
  // TypeScript to represent
  const record: Record<string, unknown> = options
  const { stdin, stdout, stderr, ...others } = record
  return {
    // With stdio given, also stdin, stdout or stderr is execa's to throw for
    ...(stdio === undefined ? others : record),
    stdio: [
      ...Array.from({ length: Math.max(3, given.length) }, (_, fd) => {
        return given[fd]
      }),
      handleOfNul,
    ],
  } as unknown as OptionsType
}
