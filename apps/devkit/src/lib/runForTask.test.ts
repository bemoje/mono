import type { TaskLog } from '@bemoje/tasks/TaskLog'
import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { runInstallForTask } from './runForTask'
import { runPkgScript } from '@bemoje/run/runPkgScript'
import { runPnpm } from '@bemoje/run/runPnpm'
import { runScriptForTask } from './runForTask'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runPkgScript', () => {
  return { runPkgScript: vi.fn() }
})
vi.mock('@bemoje/run/runPnpm', () => {
  return { runPnpm: vi.fn() }
})
const mockRun = vi.mocked(runPkgScript)
const mockInstall = vi.mocked(runPnpm)

// A repo whose package manager is pnpm, so that what is run is what that package manager is given
const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'run-for-task-')))
fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'fixture', packageManager: 'pnpm@9.15.0' })

afterAll(() => fs.removeSync(root))

const lines: string[] = []
const log: TaskLog = {
  log: (message) => lines.push(message),
  error: (message) => lines.push(`error: ${message}`),
  line: (line) => lines.push(`line: ${line}`),
}
const context = (stopSignal = new AbortController().signal) => {
  return { root, log, stopSignal }
}
const ok = {
  failed: false,
  exitCode: 0,
  stdout: '',
  stderr: '',
  isCanceled: false,
  timedOut: false,
  signal: undefined,
}
const resolves = (result: object) => {
  mockRun.mockResolvedValue(result as never)
  mockInstall.mockResolvedValue(result as never)
}
const installResolvesOnce = (result: object) => mockInstall.mockResolvedValueOnce(result as never)
const argsOf = (call = 0) => mockRun.mock.calls[call][1]

beforeEach(() => {
  mockRun.mockReset()
  mockInstall.mockReset()
  resolves(ok)
  lines.length = 0
})

describe(runScriptForTask.name, () => {
  it('should run the script by the package manager of the repo, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await runScriptForTask(['typecheck'], ctx)
    expect(mockRun).toHaveBeenCalledOnce()
    const [script, args, options] = mockRun.mock.calls[0]
    expect([script, args]).toEqual(['typecheck', []])
    expect(options).toMatchObject({ cwd: root, cancelSignal: ctx.stopSignal, reject: false })
    options!.onLine!('hello', 'stdout')
    expect(lines).toEqual(['pnpm typecheck', 'line: hello'])
  })

  it('should run nothing for an empty list of files: a tool given no file works on everything', async () => {
    await runScriptForTask(['eslint-check:no-cache', '--quiet'], context(), [])
    expect(mockRun).not.toHaveBeenCalled()
  })

  it('should give the files after the arguments, in one run', async () => {
    await runScriptForTask(['eslint-check:no-cache', '--quiet'], context(), ['a.ts', 'b.ts'])
    expect(mockRun.mock.calls[0][0]).toBe('eslint-check:no-cache')
    expect(argsOf()).toEqual(['--quiet', 'a.ts', 'b.ts'])
    expect(lines[0]).toBe('pnpm eslint-check:no-cache --quiet <2 files>')
  })

  it('should say one file as one', async () => {
    await runScriptForTask(['test'], context(), ['a.test.ts'])
    expect(lines[0]).toBe('pnpm test <1 file>')
  })

  it('should give folders in place of files when the list is too long for cmd.exe, still in one run', async () => {
    const files = Array.from({ length: 1500 }, (_, index) => `libs/lib${index % 20}/src/folder/file${index}.ts`)
    await runScriptForTask(['test'], context(), files)
    expect(mockRun).toHaveBeenCalledOnce()
    const args = argsOf()
    expect(args!.join(' ').length).toBeLessThan(7100)
    expect(args).toContain('libs/lib0/src/folder/')
    expect(lines[0]).toMatch(/^pnpm test <1500 files, as \d+ paths of which \d+ folders>$/)
  })

  it('should run what works on every file when not even the folders fit', async () => {
    const files = Array.from({ length: 400 }, (_, index) => `${'x'.repeat(30)}${index}/file.ts`)
    await runScriptForTask(['prettier-check:files'], context(), files, ['prettier-check'])
    expect(mockRun.mock.calls[0][0]).toBe('prettier-check')
    expect(argsOf()).toEqual([])
    expect(lines[0]).toBe(
      'pnpm prettier-check (400 files do not fit on a command line, even as folders: all of them)'
    )
  })

  it('should throw when the script fails', async () => {
    resolves({ ...ok, failed: true, exitCode: 1 })
    await expect(runScriptForTask(['knip-check'], context())).rejects.toThrow(
      'pnpm knip-check failed with exit code 1'
    )
  })

  it('should throw when the script is ended by a signal, which leaves it no exit code', async () => {
    resolves({ ...ok, failed: true, exitCode: undefined, signal: 'SIGTERM' })
    await expect(runScriptForTask(['knip-check'], context())).rejects.toThrow(
      'pnpm knip-check was ended by SIGTERM'
    )
  })

  it('should throw when the task is stopped', async () => {
    resolves({ ...ok, failed: true, exitCode: undefined, isCanceled: true })
    await expect(runScriptForTask(['test'], context(), ['a.test.ts'])).rejects.toThrow('pnpm test was stopped')
  })
})

describe(runInstallForTask.name, () => {
  it('should install by the package manager of the repo, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await runInstallForTask(ctx)
    const [args, options] = mockInstall.mock.calls[0]
    expect(args).toEqual(['install'])
    expect(options).toMatchObject({ cwd: root, cancelSignal: ctx.stopSignal, reject: false })
    options!.onLine!('done', 'stdout')
    expect(lines).toEqual(['pnpm install', 'line: done'])
  })

  it('should install from the lock file as it is, when frozen', async () => {
    await runInstallForTask(context(), { frozen: true })
    expect(mockInstall.mock.calls[0][0]).toEqual(['install', '--frozen-lockfile'])
  })

  it('should throw when it fails, or is stopped', async () => {
    installResolvesOnce({ ...ok, failed: true, exitCode: 1 })
    await expect(runInstallForTask(context(), { frozen: true })).rejects.toThrow(
      'pnpm install --frozen-lockfile failed with exit code 1'
    )
    installResolvesOnce({ ...ok, failed: true, exitCode: undefined, isCanceled: true })
    await expect(runInstallForTask(context())).rejects.toThrow('pnpm install was stopped')
  })
})
