import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunProgramOptions } from './types/RunProgramOptions'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'
import type * as example from '../examples/runProgram.example'

/**
 * Starts a program, by its name on the PATH or a path, with execa: the options (but for who gets Ctrl+C, which run
 * adds), the subprocess, the result and the error are execa's. Every function of run starts its target so.
 *
 * Where it differs from execa, for an option the caller did not set:
 *
 * - stdin is `'ignore'` unless stdin, stdio, input or an input file is given.
 * - A node child gets `nodeOptions: []`, not this process's, and no IPC channel unless IPC, input over it or a
 *   graceful cancel asks for one.
 * - Ending the child ends every process it started (unless `killDescendants: false`), also when this process ends and
 *   what the child left running after it exited. On Windows hidden, by a job object, which also holds what was started
 *   by a process that is gone (msys, launchers), by a helper, a Windows PowerShell that the first run starts; only
 *   Git's bash or sh waits for it, at most 20 s, once. Where `/proc` is there (Linux), by a variable of its own in the
 *   child's environment, which also what leaves its process group inherits. Elsewhere (macOS) only by execa, which
 *   needs a process group of its own: only the child is ended where it gets Ctrl+C (`'child'`, `'both'`).
 * - On Windows SIGINT and SIGTERM ask a hidden child of its own console by a real Ctrl+C, as a signal does elsewhere,
 *   where it can be asked; execa alone would end it at once.
 * - On Windows a GUI program is not hidden.
 * - A cancel signal aborted already starts nothing: it settles as a canceled run (execa would start, then end it).
 *
 * @throws Before the start, if the program is not found, its command line is too long for Windows, or Ctrl+C cannot
 * be given as asked.
 * @see {@link example}
 */
export function runProgram(program: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// No default for the options, so that a callback in them, such as a line
// listener or a transform, is typed by them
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
