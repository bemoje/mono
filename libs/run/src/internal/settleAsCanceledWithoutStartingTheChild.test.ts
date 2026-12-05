import { ExecaError } from 'execa'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { execa } from 'execa'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import platform from './platform'
import settleAsCanceledWithoutStartingTheChild from './settleAsCanceledWithoutStartingTheChild'
import { vi } from 'vitest'

// A node that takes the null byte of argv0: the child that should not start, starts
vi.mock('execa', async (importOriginal) => {
  const actual = await importOriginal<typeof import('execa')>()
  return { ...actual, execa: vi.fn((...args: Parameters<typeof actual.execa>) => actual.execa(...args)) }
})
const { execa: actualExeca } = await vi.importActual<typeof import('execa')>('execa')
const startsDespiteTheNullByte = (waitFor?: string) =>
  vi.mocked(execa).mockImplementationOnce(((file: string, args: string[], options: object) => {
    const started = actualExeca(file, args, { ...options, argv0: undefined })
    for (let tries = 0; waitFor && !fs.existsSync(waitFor) && tries < 200; tries++) {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50)
    }
    return started
  }) as never)

const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'settle-as-canceled-')))
// A child that starts a grandchild, says both ids, and after a second both write that they ran on
const startsGrandchildThatRunsOn = path.join(base, 'starts-grandchild.cjs')
fs.writeFileSync(
  startsGrandchildThatRunsOn,
  [
    'const cp = require("child_process")',
    'const fs = require("fs")',
    'const [pidsFile, marker] = process.argv.slice(2)',
    'const runsOn = `setTimeout(() => require("fs").appendFileSync(${JSON.stringify(marker)}, "ran on"), 1000)`',
    'const grandchild = cp.spawn(process.execPath, ["-e", runsOn], { stdio: "ignore", windowsHide: true })',
    'fs.writeFileSync(`${pidsFile}.part`, `${process.pid} ${grandchild.pid}`)',
    'fs.renameSync(`${pidsFile}.part`, pidsFile)',
    'eval(runsOn)',
  ].join('\n')
)
const isAlive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

describe(settleAsCanceledWithoutStartingTheChild.name, () => {
  afterEach(() => vi.restoreAllMocks())
  afterAll(() => fs.rmSync(base, { recursive: true, force: true }))

  it(
    'should end at once, with its tree, a child that started despite the null byte',
    { timeout: 30_000 },
    async () => {
      const [pidsFile, marker] = [path.join(base, 'pids.txt'), path.join(base, 'tree-marker.txt')]
      startsDespiteTheNullByte(pidsFile)
      const subprocess = settleAsCanceledWithoutStartingTheChild(
        process.execPath,
        [startsGrandchildThatRunsOn, pidsFile, marker],
        { cancelSignal: AbortSignal.abort() }
      )
      expect(subprocess.pid).toBeTypeOf('number')
      const pids = fs.readFileSync(pidsFile, 'utf8').split(' ').map(Number)
      await expect(subprocess).rejects.toMatchObject({ isCanceled: true })
      await new Promise((resolve) => setTimeout(resolve, 2000))
      expect(fs.existsSync(marker)).toBe(false)
      expect(pids.filter(isAlive)).toEqual([])
    }
  )

  it('should end only the child off Windows with killDescendants: false', { timeout: 30_000 }, async () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    const marker = path.join(base, 'child-marker.txt')
    startsDespiteTheNullByte()
    const subprocess = settleAsCanceledWithoutStartingTheChild(
      process.execPath,
      ['-e', 'setTimeout(() => require("fs").writeFileSync(process.argv[1], "ran on"), 1000)', marker],
      { cancelSignal: AbortSignal.abort(), killDescendants: false, reject: false }
    )
    expect(subprocess.pid).toBeTypeOf('number')
    expect(await subprocess).toBeInstanceOf(ExecaError)
    await new Promise((resolve) => setTimeout(resolve, 1500))
    expect(fs.existsSync(marker)).toBe(false)
    expect(isAlive(subprocess.pid!)).toBe(false)
  })
})
