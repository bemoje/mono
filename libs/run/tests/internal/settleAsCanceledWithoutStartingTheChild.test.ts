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
import { platform } from '../../src/internal/platform'
import { settleAsCanceledWithoutStartingTheChild } from '../../src/internal/settleAsCanceledWithoutStartingTheChild'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

// A node that takes the null byte of argv0: the child that should not start, starts
vi.mock('execa', async (importOriginal) => {
  const actual = await importOriginal<typeof import('execa')>()
  return {
    ...actual,
    execa: vi.fn((...args: Parameters<typeof actual.execa>) => {
      return actual.execa(...args)
    }),
  }
})
const { execa: actualExeca } = await vi.importActual<typeof import('execa')>('execa')
const startsDespiteTheNullByte = (waitFor?: string) => {
  return vi.mocked(execa).mockImplementationOnce(((file: string, args: string[], options: object) => {
    const started = actualExeca(file, args, { ...options, argv0: undefined })
    for (let tries = 0; waitFor && !fs.existsSync(waitFor) && tries < 200; tries++) {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50)
    }
    return started
  }) as never)
}

const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'settle-as-canceled-')))
// A child that starts a grandchild, says it did, and after 2 s both write that they ran on. Not checked by their ids:
// under load Windows gives the id of a process that ended to a new one within that time
const startsGrandchildThatRunsOn = path.join(base, 'starts-grandchild.cjs')
fs.writeFileSync(
  startsGrandchildThatRunsOn,
  [
    'const cp = require("child_process")',
    'const fs = require("fs")',
    'const [startedFile, marker] = process.argv.slice(2)',
    'const runsOn = `setTimeout(() => require("fs").appendFileSync(${JSON.stringify(marker)}, "ran on"), 2000)`',
    'cp.spawn(process.execPath, ["-e", runsOn], { stdio: "ignore", windowsHide: true })',
    'fs.writeFileSync(startedFile, "started")',
    'eval(runsOn)',
  ].join('\n')
)

describe(settleAsCanceledWithoutStartingTheChild.name, () => {
  afterEach(() => {
    return vi.restoreAllMocks()
  })
  afterAll(() => {
    return removeWhenFree(base)
  })

  it(
    'should end at once, with its tree, a child that started despite the null byte',
    { timeout: 30_000 },
    async () => {
      const [startedFile, marker] = [path.join(base, 'started.txt'), path.join(base, 'tree-marker.txt')]
      startsDespiteTheNullByte(startedFile)
      const subprocess = settleAsCanceledWithoutStartingTheChild(
        process.execPath,
        [startsGrandchildThatRunsOn, startedFile, marker],
        { cancelSignal: AbortSignal.abort() }
      )
      expect([subprocess.pid, fs.existsSync(startedFile)]).toEqual([expect.any(Number), true])
      await expect(subprocess).rejects.toMatchObject({ isCanceled: true })
      await new Promise((resolve) => {
        return setTimeout(resolve, 3000)
      })
      expect(fs.existsSync(marker)).toBe(false)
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
    await new Promise((resolve) => {
      return setTimeout(resolve, 1500)
    })
    expect(fs.existsSync(marker)).toBe(false)
  })
})
