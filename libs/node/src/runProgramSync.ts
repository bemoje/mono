import MAX_OUTPUT_LENGTH from './internal/MAX_OUTPUT_LENGTH'
import type { ProgramResult } from './runProgram'
import type { RunProgramOptions } from './runProgram'
import assertProgramFound from './internal/assertProgramFound'
import { execaSync } from 'execa'
import settle from './internal/settle'
import toProgramResult from './internal/toProgramResult'

/** The options of `runProgramSync`: those of `runProgram` that a program this process waits for can have. */
export type RunProgramSyncOptions = Pick<RunProgramOptions, 'cwd' | 'env' | 'stdio' | 'input' | 'throwOnFailure'>

/**
 * Starts a program with its arguments, without a shell, waits for it in this process, and returns its exit code and
 * what it wrote, as `runProgram` does, for a caller that is not async.
 *
 * What it cannot do, since nothing else runs in this process while it waits: tell each line as it comes, be canceled,
 * time out, or run detached. `output` is what it wrote to stdout, then to stderr, not in the order it came. When this
 * process is ended while it waits, only the program itself is ended with it. With inherited output, Ctrl+C is left to
 * the program, as with `runProgram`.
 *
 * @throws {Error} If the program cannot be started (code ENOENT when there is no such program), or it writes more
 * than can be kept. A `ProgramError` when it fails and `throwOnFailure` is set.
 */
export function runProgramSync(
  program: string,
  args: readonly string[] = [],
  options: RunProgramSyncOptions = {}
): ProgramResult {
  const { cwd, env, stdio = 'pipe', input, throwOnFailure = false } = options
  assertProgramFound(program, cwd, env)
  // Ctrl+C reaches the program as well, and this process does not end on it while it waits
  const leaveSigintToChild = () => {}
  if (stdio === 'inherit') {
    process.on('SIGINT', leaveSigintToChild)
  }
  try {
    const run = execaSync(program, args, {
      cwd,
      env,
      ...(input === undefined ? { stdin: stdio === 'pipe' ? 'ignore' : stdio } : { input }),
      stdout: stdio,
      stderr: stdio,
      all: stdio === 'pipe',
      encoding: 'utf8',
      stripFinalNewline: false,
      maxBuffer: MAX_OUTPUT_LENGTH,
      reject: false,
      windowsHide: true,
    })
    return settle(program, args, toProgramResult(run, { canceled: false, timedOut: false }), throwOnFailure)
  } finally {
    process.off('SIGINT', leaveSigintToChild)
  }
}
