import WINDOWS_JOB_HELPER_SCRIPT from './WINDOWS_JOB_HELPER_SCRIPT'
import cp from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/**
 * Starts the job helper (`WINDOWS_JOB_HELPER_SCRIPT`), a hidden Windows PowerShell, and waits until it is ready,
 * blocking: a child started before its job exists can start what escapes it. Then it does not keep this process
 * running. It is a child of this one in node's own job, so when this process ends in any way, a forced kill included,
 * Windows ends the helper, closes its jobs, and ends what is in those that end with it.
 *
 * Its status is `'failed'` when it ends, is not ready in time, or cannot start: Windows PowerShell missing, or in
 * Constrained Language Mode, which does not allow Add-Type.
 *
 * @param script - Only for a test: what the helper runs.
 * @param readyInMs - Only for a test: how long it is waited for.
 */
export default function startWindowsJobHelper(
  script = WINDOWS_JOB_HELPER_SCRIPT,
  readyInMs = 10_000
): {
  status: () => 'ready' | 'failed'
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
  let status = waitForStatusFile(statusFile, readyInMs)
  const fail = () => {
    status = 'failed'
  }
  helper.once('error', fail).once('exit', fail)
  helper.stdin.on('error', fail)
  if (status === 'failed') {
    helper.kill()
  }
  helper.unref()
  ;(helper.stdin as unknown as { unref: () => void }).unref()
  const send = (line: string) => {
    if (status === 'ready') {
      helper.stdin.write(`${line}\n`)
    }
  }
  return {
    status: () => status,
    add: (pid, startedAtMs, endsWithThisProcess) =>
      send(`add ${pid} ${startedAtMs} ${endsWithThisProcess ? 1 : 0}`),
    end: (pid) => send(`end ${pid}`),
    release: (pid) => send(`release ${pid}`),
  }
}

function toEncodedCommand(script: string): string {
  return Buffer.from(script, 'utf16le').toString('base64')
}

/** Blocks until the helper has written its status, or the time is up, which counts as failed. */
function waitForStatusFile(file: string, readyInMs: number): 'ready' | 'failed' {
  const sleeper = new Int32Array(new SharedArrayBuffer(4))
  for (const until = Date.now() + readyInMs; Date.now() < until; Atomics.wait(sleeper, 0, 0, 5)) {
    const content = readStatusFile(file)
    if (content === 'ready' || content === 'failed') {
      fs.rm(file, { force: true }, () => {})
      return content
    }
  }
  return 'failed'
}

/** Its content, or `''` while it is not there or cannot be read yet: its writer or a scanner may hold it open. */
function readStatusFile(file: string): string {
  try {
    return fs.readFileSync(file, 'utf8').trim()
  } catch {
    return ''
  }
}
