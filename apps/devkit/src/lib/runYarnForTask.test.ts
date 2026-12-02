import type { TaskLog } from '@bemoje/tasks/Task'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runChild } from '@bemoje/monorepo/runChild'
import { runYarnForTask } from './runYarnForTask'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/runChild', () => ({ runChild: vi.fn() }))
const mockRunChild = vi.mocked(runChild)

describe(runYarnForTask.name, () => {
  const corepackRoot = process.env.COREPACK_ROOT
  const lines: string[] = []
  const log: TaskLog = {
    log: (message) => lines.push(message),
    error: (message) => lines.push(`error: ${message}`),
    line: (line) => lines.push(`line: ${line}`),
  }
  const context = (stopSignal = new AbortController().signal) => ({ root: 'C:/repo', log, stopSignal })
  const ok = { exitCode: 0, stdout: '', stderr: '', output: '' }
  const yarnArgsOf = (call = 0) => mockRunChild.mock.calls[call][1].slice(1)

  beforeEach(() => {
    process.env.COREPACK_ROOT = 'C:/corepack'
    mockRunChild.mockReset().mockResolvedValue(ok)
    lines.length = 0
  })
  afterEach(() => {
    if (corepackRoot === undefined) {
      delete process.env.COREPACK_ROOT
    } else {
      process.env.COREPACK_ROOT = corepackRoot
    }
  })

  it('should run yarn of corepack with this node, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await runYarnForTask(['typecheck'], ctx)
    expect(mockRunChild).toHaveBeenCalledOnce()
    const [command, args, options] = mockRunChild.mock.calls[0]
    expect(command).toBe(process.execPath)
    expect(args).toEqual([upath.join('C:/corepack', 'dist', 'yarn.js'), 'typecheck'])
    expect(options).toMatchObject({ cwd: 'C:/repo', signal: ctx.stopSignal })
    options!.onLine!('hello', 'stdout')
    expect(lines).toContain('line: hello')
  })

  it('should run the yarn on the PATH when corepack did not start this', async () => {
    delete process.env.COREPACK_ROOT
    await runYarnForTask(['install', '--immutable'], context())
    expect(mockRunChild.mock.calls[0].slice(0, 2)).toEqual(['yarn', ['install', '--immutable']])
  })

  it('should run nothing for an empty list of files: a tool given no file works on everything', async () => {
    await runYarnForTask(['eslint-check:no-cache', '--quiet'], context(), [])
    expect(mockRunChild).not.toHaveBeenCalled()
  })

  it('should give the files after the arguments, in one run', async () => {
    await runYarnForTask(['eslint-check:no-cache', '--quiet'], context(), ['a.ts', 'b.ts'])
    expect(yarnArgsOf()).toEqual(['eslint-check:no-cache', '--quiet', 'a.ts', 'b.ts'])
    expect(lines[0]).toBe('yarn eslint-check:no-cache --quiet <2 files>')
  })

  it('should give folders in place of files when the list is too long for cmd.exe, still in one run', async () => {
    const files = Array.from({ length: 1500 }, (_, index) => `libs/lib${index % 20}/src/folder/file${index}.ts`)
    await runYarnForTask(['test'], context(), files)
    expect(mockRunChild).toHaveBeenCalledOnce()
    const args = yarnArgsOf()
    expect(args.join(' ').length).toBeLessThan(7100)
    expect(args).toContain('libs/lib0/src/folder/')
    expect(lines[0]).toMatch(/^yarn test <1500 files, as \d+ paths of which \d+ folders>$/)
  })

  it('should run what works on every file when not even the folders fit', async () => {
    const files = Array.from({ length: 400 }, (_, index) => `${'x'.repeat(30)}${index}/file.ts`)
    await runYarnForTask(['prettier-check:files'], context(), files, ['prettier-check'])
    expect(yarnArgsOf()).toEqual(['prettier-check'])
  })

  it('should throw when yarn fails', async () => {
    mockRunChild.mockResolvedValue({ ...ok, exitCode: 1 })
    await expect(runYarnForTask(['knip-check'], context())).rejects.toThrow(
      'yarn knip-check failed with exit code 1'
    )
  })

  it('should throw when the task is stopped', async () => {
    const controller = new AbortController()
    mockRunChild.mockImplementation(async () => {
      controller.abort()
      return { ...ok, exitCode: 1 }
    })
    await expect(runYarnForTask(['test'], context(controller.signal), ['a.test.ts'])).rejects.toThrow('stopped')
  })
})
