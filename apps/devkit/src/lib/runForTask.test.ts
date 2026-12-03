import type { ProgramResult } from '@bemoje/node/ProgramResult'
import type { TaskLog } from '@bemoje/tasks/TaskLog'
import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { runInstallForTask } from './runForTask'
import { runProgram } from '@bemoje/node/runProgram'
import { runScriptForTask } from './runForTask'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/node/runProgram', () => {
  return { runProgram: vi.fn() }
})
const mockRunProgram = vi.mocked(runProgram)

// A repo whose package manager is pnpm, so that what is run is what that package manager is given
const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'run-for-task-')))
fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'fixture', packageManager: 'pnpm@9.15.0' })

const corepackRoot = process.env.COREPACK_ROOT
afterAll(() => {
  fs.removeSync(root)
  if (corepackRoot !== undefined) {
    process.env.COREPACK_ROOT = corepackRoot
  }
})

const lines: string[] = []
const log: TaskLog = {
  log: (message) => lines.push(message),
  error: (message) => lines.push(`error: ${message}`),
  line: (line) => lines.push(`line: ${line}`),
}
const context = (stopSignal = new AbortController().signal) => {
  return { root, log, stopSignal }
}
const ok: ProgramResult = {
  exitCode: 0,
  stdout: '',
  stderr: '',
  output: '',
  canceled: false,
  timedOut: false,
  endedBySignal: undefined,
}
const argsOf = (call = 0) => mockRunProgram.mock.calls[call][1]

beforeEach(() => {
  // The package manager on the PATH, as it is typed
  delete process.env.COREPACK_ROOT
  mockRunProgram.mockReset().mockResolvedValue(ok)
  lines.length = 0
})

describe(runScriptForTask.name, () => {
  it('should run the script by the package manager of the repo, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await runScriptForTask(['typecheck'], ctx)
    expect(mockRunProgram).toHaveBeenCalledOnce()
    const [program, args, options] = mockRunProgram.mock.calls[0]
    expect([program, args]).toEqual(['pnpm', ['run', 'typecheck']])
    expect(options).toMatchObject({ cwd: root, signal: ctx.stopSignal })
    options!.onLine!('hello', 'stdout')
    expect(lines).toEqual(['pnpm typecheck', 'line: hello'])
  })

  it('should run nothing for an empty list of files: a tool given no file works on everything', async () => {
    await runScriptForTask(['eslint-check:no-cache', '--quiet'], context(), [])
    expect(mockRunProgram).not.toHaveBeenCalled()
  })

  it('should give the files after the arguments, in one run', async () => {
    await runScriptForTask(['eslint-check:no-cache', '--quiet'], context(), ['a.ts', 'b.ts'])
    expect(argsOf()).toEqual(['run', 'eslint-check:no-cache', '--quiet', 'a.ts', 'b.ts'])
    expect(lines[0]).toBe('pnpm eslint-check:no-cache --quiet <2 files>')
  })

  it('should say one file as one', async () => {
    await runScriptForTask(['test'], context(), ['a.test.ts'])
    expect(lines[0]).toBe('pnpm test <1 file>')
  })

  it('should give folders in place of files when the list is too long for cmd.exe, still in one run', async () => {
    const files = Array.from({ length: 1500 }, (_, index) => `libs/lib${index % 20}/src/folder/file${index}.ts`)
    await runScriptForTask(['test'], context(), files)
    expect(mockRunProgram).toHaveBeenCalledOnce()
    const args = argsOf()
    expect(args!.join(' ').length).toBeLessThan(7100)
    expect(args).toContain('libs/lib0/src/folder/')
    expect(lines[0]).toMatch(/^pnpm test <1500 files, as \d+ paths of which \d+ folders>$/)
  })

  it('should run what works on every file when not even the folders fit', async () => {
    const files = Array.from({ length: 400 }, (_, index) => `${'x'.repeat(30)}${index}/file.ts`)
    await runScriptForTask(['prettier-check:files'], context(), files, ['prettier-check'])
    expect(argsOf()).toEqual(['run', 'prettier-check'])
    expect(lines[0]).toBe(
      'pnpm prettier-check (400 files do not fit on a command line, even as folders: all of them)'
    )
  })

  it('should throw when the script fails', async () => {
    mockRunProgram.mockResolvedValue({ ...ok, exitCode: 1 })
    await expect(runScriptForTask(['knip-check'], context())).rejects.toThrow(
      'pnpm knip-check failed with exit code 1'
    )
  })

  it('should throw when the task is stopped', async () => {
    mockRunProgram.mockResolvedValue({ ...ok, exitCode: 1, canceled: true })
    await expect(runScriptForTask(['test'], context(), ['a.test.ts'])).rejects.toThrow('pnpm test was stopped')
  })
})

describe(runInstallForTask.name, () => {
  it('should install by the package manager of the repo, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await runInstallForTask(ctx)
    const [program, args, options] = mockRunProgram.mock.calls[0]
    expect([program, args]).toEqual(['pnpm', ['install']])
    expect(options).toMatchObject({ cwd: root, signal: ctx.stopSignal })
    options!.onLine!('done', 'stdout')
    expect(lines).toEqual(['pnpm install', 'line: done'])
  })

  it('should install from the lock file as it is, when frozen', async () => {
    await runInstallForTask(context(), { frozen: true })
    expect(argsOf()).toEqual(['install', '--frozen-lockfile'])
  })

  it('should throw when it fails, or is stopped', async () => {
    mockRunProgram.mockResolvedValueOnce({ ...ok, exitCode: 1 })
    await expect(runInstallForTask(context(), { frozen: true })).rejects.toThrow(
      'pnpm install --frozen-lockfile failed with exit code 1'
    )
    mockRunProgram.mockResolvedValueOnce({ ...ok, exitCode: 1, canceled: true })
    await expect(runInstallForTask(context())).rejects.toThrow('pnpm install was stopped')
  })
})
