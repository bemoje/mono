import WINDOWS_JOB_HELPER_SCRIPT from './WINDOWS_JOB_HELPER_SCRIPT'
import cp from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

type Status = 'starting' | 'ready' | 'failed'

/**
 * Starts the job helper (`WINDOWS_JOB_HELPER_SCRIPT`), a hidden Windows PowerShell, without waiting for it: what is
 * sent before it is ready waits in its stdin. It does not keep this process running. It is a child of this one in
 * node's own job, so when this process ends in any way, a forced kill included, Windows ends the helper, closes its
 * jobs, and ends what is in those that end with it.
 *
 * Its status is read from the file it writes when asked while `'starting'`; `'failed'` where Windows PowerShell is
 * missing or in Constrained Language Mode, which does not allow Add-Type, and when the helper ends.
 *
 * @param script - Only for a test: what the helper runs.
 */
export default function startWindowsJobHelper(script = WINDOWS_JOB_HELPER_SCRIPT): {
  status: () => Status
  waitWhileStarting: (atMostMs: number) => Status
  add: (pid: number, startedAtMs: number, endsWithThisProcess: boolean) => void
  end: (pid: number) => void
  release: (pid: number) => void
} {
  const statusFile = path.join(os.tmpdir(), `bemoje-run-job-helper-${process.pid}-${Date.now()}`)
  const { SystemRoot = 'C:\\Windows' } = process.env
  const helper = cp.spawn(
    path.win32.join(SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', toEncodedCommand(script)],
    {
      stdio: ['pipe', 'ignore', 'ignore'],
      windowsHide: true,
      // Windows PowerShell does not start without SystemRoot
      env: { ...process.env, SystemRoot, BEMOJE_RUN_JOB_HELPER_STATUS: statusFile },
    }
  )
  // Also when no status is read after it was written
  process.once('exit', () => fs.rmSync(statusFile, { force: true }))
  let status: Status = 'starting'
  const readStatus = () => {
    const written = status === 'starting' ? readStatusFile(statusFile) : ''
    if (written === 'ready' || written === 'failed') {
      status = written
      fs.rm(statusFile, { force: true }, () => {})
    }
    return status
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
      helper.stdin.write(`${line}\n`)
    }
  }
  return {
    status: readStatus,
    waitWhileStarting: (atMostMs) => {
      const sleeper = new Int32Array(new SharedArrayBuffer(4))
      for (const until = Date.now() + atMostMs; readStatus() === 'starting' && Date.now() < until;) {
        Atomics.wait(sleeper, 0, 0, 5)
      }
      return status
    },
    add: (pid, startedAtMs, endsWithThisProcess) =>
      send(`add ${pid} ${startedAtMs} ${endsWithThisProcess ? 1 : 0}`),
    end: (pid) => send(`end ${pid}`),
    release: (pid) => send(`release ${pid}`),
  }
}

function toEncodedCommand(script: string): string {
  return Buffer.from(script, 'utf16le').toString('base64')
}

/** Its content, or `''` while it is not there or cannot be read yet: its writer or a scanner may hold it open. */
function readStatusFile(file: string): string {
  try {
    return fs.readFileSync(file, 'utf8').trim()
  } catch {
    return ''
  }
}
