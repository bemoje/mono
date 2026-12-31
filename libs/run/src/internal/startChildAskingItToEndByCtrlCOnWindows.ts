import { ChildProcess } from 'node:child_process'
import type { Options } from 'execa'
import type { ResultPromise } from 'execa'
import { doesChildShareConsoleOnWindows } from './doesChildShareConsoleOnWindows'
import fs from 'node:fs'
import { getWindowsJobHelperOfThisProcess } from './getWindowsJobHelperOfThisProcess'
import path from 'node:path'
import { platform } from './platform'

// STATUS_CONTROL_C_EXIT of Windows
const EXIT_CODE_OF_CTRL_C = 3_221_225_786

/**
 * Starts the child by `startChild`, an execa call, so that on Windows execa's SIGINT or SIGTERM (a kill, a timeout, a
 * cancel signal, too much output) asks it to end by a real Ctrl+C from the job helper, as a signal does elsewhere. It
 * is ended at once, as execa does, for another signal, and when it cannot be asked:
 *
 * - In the console of this process, Ctrl+C would reach this process and the terminal too. A detached one is held by
 *   another process, and a GUI program has none.
 * - cmd.exe, also of a `.cmd` file or a shell, would print `Terminate batch job (Y/N)?` and run on.
 * - An msys program (Git's bash and sh, what its usr\bin holds) ignores Ctrl+C of a console that is not its terminal.
 * - The helper is not ready, or found that Ctrl+C is not taken.
 *
 * execa binds the kill of the child while it starts it, so that kill is swapped in only for the start. An exit by
 * Ctrl+C after an ask is told as the signal first asked, as execa tells it elsewhere.
 */
export function startChildAskingItToEndByCtrlCOnWindows(
  /** Its full path: the one execa starts. */
  program: string,
  /** As execa is called with them. */
  options: Options,
  startChild: () => ResultPromise,
  {
    isMsys,
  }: {
    /** Whether the call runs msys code, which orphans what it starts: Git's bash or sh, by its launcher. */
    isMsys: boolean
  }
): ResultPromise {
  if (
    !platform.isWindows() ||
    doesChildShareConsoleOnWindows(options) ||
    options.detached ||
    options.shell ||
    /(^|\\)cmd\.exe$|\.(cmd|bat)$/i.test(program) ||
    isMsys ||
    ['msys-2.0.dll', 'cygwin1.dll'].some((dll) => {
      return fs.existsSync(path.join(path.dirname(program), dll))
    })
  ) {
    return startChild()
  }
  const helper = getWindowsJobHelperOfThisProcess()
  const startedAtMs = Date.now()
  const realKill = ChildProcess.prototype.kill
  const started: { child?: ChildProcess } = {}
  let askedSignal: NodeJS.Signals | undefined
  ChildProcess.prototype.kill = function (this: ChildProcess, signal?: NodeJS.Signals | number) {
    if (
      this === started.child &&
      (signal === 'SIGINT' || signal === 'SIGTERM') &&
      this.exitCode === null &&
      this.signalCode === null &&
      helper.ask(this.pid!, startedAtMs)
    ) {
      askedSignal ??= signal
      Object.assign(this, { killed: true })
      return true
    }
    return realKill.call(this, signal)
  }
  let subprocess: ResultPromise
  try {
    subprocess = startChild()
  } finally {
    ChildProcess.prototype.kill = realKill
  }
  const child = subprocess.nodeChildProcess
  started.child = child
  const emit = child.emit as (event: string | symbol, ...args: unknown[]) => boolean
  // 'close' tells the exit code and the signal that 'exit' left on the child
  child.emit = function (this: ChildProcess, event: string | symbol, ...args: unknown[]) {
    if (event === 'exit' && askedSignal && args[0] === EXIT_CODE_OF_CTRL_C) {
      Object.assign(this, { exitCode: null, signalCode: askedSignal })
      return emit.call(this, event, null, askedSignal)
    }
    return emit.call(this, event, ...args)
  }
  return subprocess
}
