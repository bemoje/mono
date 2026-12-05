import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPackageManager } from '../getPackageManager'
import { it } from 'vitest'
import { pathToFileURL } from 'node:url'
import { run } from '@bemoje/run/run'
import { runInstall } from '../runInstall'
import { vi } from 'vitest'

vi.mock('@bemoje/run/run', () => {
  return {
    run: vi.fn(async () => {
      return { exitCode: 0 }
    }),
  }
})

describe(runInstall.name, () => {
  it('should install by the package manager of the repo, from the lock file as it is when frozen', async () => {
    const cwd = process.cwd()
    await runInstall({ cwd, stdio: 'inherit' })
    const { target, args } = getPackageManager().install()
    expect(run).toHaveBeenLastCalledWith({ packageManager: 'yarn' }, args, { cwd, stdio: 'inherit' })
    await runInstall({ frozen: true, cwd: pathToFileURL(cwd) })
    expect(run).toHaveBeenLastCalledWith(target, getPackageManager().install({ frozen: true }).args, {
      cwd: pathToFileURL(cwd),
    })
    await runInstall()
    expect(vi.mocked(run).mock.lastCall![1]).toEqual(getPackageManager().install().args)
  })
})
