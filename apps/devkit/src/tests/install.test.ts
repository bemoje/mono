import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { install } from '../tasks/install'
import { it } from 'vitest'
import { runInstall } from '@bemoje/monorepo/runInstall'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/runInstall', () => {
  return {
    runInstall: vi.fn(async () => {
      return { failed: false }
    }),
  }
})

// The package manager of this repo, yarn
const root = getRepoRootDirpath()
const lines: string[] = []
const context = (isFix: boolean) => {
  lines.length = 0
  vi.mocked(runInstall).mockClear()
  const log = {
    log: (line: string) => {
      return lines.push(line)
    },
    line: vi.fn(),
  }
  return { root, isFix, stopSignal: new AbortController().signal, log } as unknown as TaskContext
}

describe(install.name, () => {
  it('should install by the package manager of the repo from the lock file as it is, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context(false)
    await install.run!(ctx)
    expect(runInstall).toHaveBeenCalledExactlyOnceWith({
      frozen: true,
      cwd: root,
      cancelSignal: ctx.stopSignal,
      reject: false,
      onLine: ctx.log.line,
    })
    expect(lines).toEqual(['yarn install --immutable'])
  })

  it('should install what the package.json files ask for with fix', async () => {
    await install.run!(context(true))
    expect(vi.mocked(runInstall).mock.calls[0][0]).toMatchObject({ frozen: false })
    expect(lines).toEqual(['yarn install'])
  })

  it('should fail as the install does', async () => {
    const ctx = context(false)
    vi.mocked(runInstall).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(install.run!(ctx)).rejects.toThrow('yarn install --immutable failed with exit code 1')
  })
})
