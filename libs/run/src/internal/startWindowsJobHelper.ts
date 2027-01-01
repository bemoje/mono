import { isSystemError } from './isSystemError'
import { toError } from '@bemoje/fn/toError'
import { WINDOWS_JOB_HELPER_SCRIPT } from './WINDOWS_JOB_HELPER_SCRIPT'
import cp from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

type Status = 'starting' | 'ready' | 'failed'

/**
 * Starts the job helper, a hidden Windows PowerShell, without waiting for it: what is sent before it is ready waits
 * in its stdin. A command is there once its function returns, however busy the thread is then. It does not keep this
 * process running. It is a child of this one in node's own job, so when this process ends in any way, a forced kill
 * included, Windows ends the helper, closes its jobs, and ends what is in those that end with it.
 */
export function startWindowsJobHelper(
  /** Only for a test: what the helper runs. */
  script: string = WINDOWS_JOB_HELPER_SCRIPT
): {
  /**
   * Read from the file it writes, when asked while `'starting'`; `'failed'` where Windows PowerShell is missing or in
   * Constrained Language Mode, which does not allow Add-Type, and when the helper ends. A wait ends then too.
   */
  status: () => Status
  waitWhileStarting: (atMostMs: number) => Status
  add: (pid: number, startedAtMs: number, endsWithThisProcess: boolean) => void
  end: (pid: number) => void
  release: (pid: number) => void
  /** Whether a child can be asked to end by Ctrl+C: the helper is `'ready'` and found that Ctrl+C is taken. */
  canAsk: () => boolean
  /** Sends nothing and says `false` where no child can be asked. */
  ask: (pid: number, startedAtMs: number) => boolean
} {
  const statusFile = path.join(os.tmpdir(), `bemoje-run-job-helper-${crypto.randomUUID()}`)
  const { SystemRoot = 'C:\\Windows' } = process.env
  const helper = cp.spawn(
    path.win32.join(SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', toEncodedCommand(script)],
    {
      stdio: ['pipe', 'ignore', 'ignore'],
      windowsHide: true,
      // Windows PowerShell does not start without %SystemRoot%
      env: { ...process.env, SystemRoot, BEMOJE_RUN_JOB_HELPER_STATUS: statusFile },
    }
  )
  // Also when no status is read after it was written
  process.once('exit', () => {
    try {
      fs.rmSync(statusFile, { force: true })
    } catch {
      // Held by the helper that still writes it. An exit handler must not
      // throw, and no wait is worth it: the file stays in the temp directory
    }
  })
  let status: Status = 'starting'
  let isCtrlCTaken = false
  const readStatus = () => {
    const [written, ctrlC] = (status === 'starting' ? readStatusFile(statusFile) : '').split(' ')
    if (written === 'ready' || written === 'failed') {
      status = written
      isCtrlCTaken = ctrlC === '1'
      fs.rm(statusFile, { force: true }, () => {})
    }
    return status
  }
  const canAsk = () => {
    return readStatus() === 'ready' && isCtrlCTaken
  }
  const fail = () => {
    status = 'failed'
    fs.rm(statusFile, { force: true }, () => {})
  }
  helper.once('error', fail).once('exit', fail)
  helper.stdin.on('error', fail)
  helper.unref()
  ;(helper.stdin as unknown as { unref: () => void }).unref()
  const send = (line: string) => {
    if (status !== 'failed') {
      // Not the stream's public write: while an earlier one completes, it holds
      // the line back until the event loop turns, and what msys starts before
      // the child is added is never found. The private one hands it to Windows
      // at once, in order, never blocking
      helper.stdin._write(`${line}\n`, 'utf8', (error) => {
        if (error) {
          fail()
        }
      })
    }
  }
  return {
    status: readStatus,
    waitWhileStarting: (atMostMs) => {
      const sleeper = new Int32Array(new SharedArrayBuffer(4))
      for (const until = Date.now() + atMostMs; readStatus() === 'starting' && Date.now() < until;) {
        // Its exit is not heard of while this waits: signal 0 only looks. Read
        // again, for what it wrote before it ended
        if (!(helper.pid && helper.kill(0)) && readStatus() === 'starting') {
          fail()
        }
        Atomics.wait(sleeper, 0, 0, 5)
      }
      return status
    },
    add: (pid, startedAtMs, endsWithThisProcess) => {
      return send(`add ${pid} ${startedAtMs} ${endsWithThisProcess ? 1 : 0}`)
    },
    end: (pid) => {
      return send(`end ${pid}`)
    },
    release: (pid) => {
      return send(`release ${pid}`)
    },
    canAsk,
    ask: (pid, startedAtMs) => {
      const can = canAsk()
      if (can) {
        send(`ask ${pid} ${startedAtMs}`)
      }
      return can
    },
  }
}

function toEncodedCommand(script: string): string {
  return Buffer.from(script, 'utf16le').toString('base64')
}

// `''` while the file is not there or cannot be read yet: its writer or a
// scanner may hold it open
function readStatusFile(file: string): string {
  try {
    return fs.readFileSync(file, 'utf8').trim()
  } catch (error) {
    if (!isSystemError(error)) {
      throw toError(error)
    }
    return ''
  }
}
