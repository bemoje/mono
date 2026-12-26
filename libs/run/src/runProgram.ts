import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunProgramOptions } from './types/RunProgramOptions'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts a program, by its name on the PATH or a path, with execa: the options (and `ctrlC`), the subprocess, the
 * result and the error are execa's. Every function of run starts its target so. Where it differs from execa, for an
 * option the caller did not set:
 *
 * - `stdin` is `'ignore'` unless `stdin`, `stdio`, `input` or `inputFile` is given.
 * - A node child gets `nodeOptions: []`, not this process's, and no IPC channel unless `ipc`, `ipcInput` or
 *   `gracefulCancel` asks for one.
 * - Ending the child ends every process it started (`killDescendants`), also when this process ends and what the
 *   child left running after it exited. On Windows hidden, by a job object, which also holds what was started by a
 *   process that is gone (msys, launchers), by a helper, a Windows PowerShell that the first run starts; only Git's
 *   bash or sh waits for it, at most 2 s, once. Where `/proc` is there (Linux), by a variable of its own in the
 *   child's environment, which also what leaves its process group inherits. Elsewhere (macOS) only by execa's
 *   `killDescendants`, which needs a process group of its own: only the child for a `ctrlC` of `'child'` or `'both'`.
 * - On Windows SIGINT and SIGTERM ask a hidden child of its own console by a real Ctrl+C, as a signal does elsewhere,
 *   where it can be asked (`startChildAskingItToEndByCtrlCOnWindows`); execa ends it at once.
 * - On Windows a GUI program is not hidden: `windowsHide` is `false` for it.
 * - A `cancelSignal` aborted already starts nothing: it settles as a canceled run (execa would start, then end it).
 *
 * @example
 * ```ts
 * const { stdout } = await runProgram('git', ['status', '--short'])
 * ```
 * @throws {Error} Before the start, if the program is not there (`program not found on the PATH`), its command line
 * is too long for Windows, or `ctrlC` cannot be kept.
 */
export function runProgram(program: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runProgram<OptionsType extends RunProgramOptions>(
  program: string,
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runProgram(
  program: string,
  args: readonly string[] = [],
  options: RunProgramOptions = {}
): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return {
      file: program,
      fileArguments: args,
      options: execaOptions,
    }
  })
}
