import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunFileOptions } from './types/RunFileOptions'
import { callFileByExtension } from './internal/callFileByExtension'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts a file by its extension, as `runProgram` starts a program: `.js .mjs .cjs` by node, `.ts .mts .cts` by node
 * with tsx, `.sh .bash` by bash, `.ps1` by PowerShell 7 (`-File`). A file of no such extension by the interpreter its
 * shebang names, on every system; with no shebang it is started itself (`.exe`, `.cmd`). A relative path is taken from
 * cwd.
 *
 * @example
 * ```ts
 * await runFile('scripts/build.ts', ['--prod'], { stdout: 'inherit' })
 * ```
 * @throws {Error} Before the start, if the file is not there, is no program the system starts, or what runs it is
 * not there: the interpreter of its shebang, or tsx for a TypeScript file.
 */
export function runFile(file: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runFile<OptionsType extends RunFileOptions>(
  file: string,
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runFile(file: string, args: readonly string[] = [], options: RunFileOptions = {}): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callFileByExtension(file, args, execaOptions)
  })
}
