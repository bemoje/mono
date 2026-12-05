import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPackageManager } from '../getPackageManager'
import { it } from 'vitest'
import { pathToFileURL } from 'node:url'
import { runInstall } from '../runInstall'
import { runYarn } from '@bemoje/run/runYarn'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runYarn', () => {
  return {
    runYarn: vi.fn(async () => {
      return { exitCode: 0 }
    }),
  }
})

describe(runInstall.name, () => {
  it('should install by the package manager of the repo, from the lock file as it is when frozen', async () => {
    const cwd = process.cwd()
    await runInstall({ cwd, stdio: 'inherit' })
    const { packageManager, args } = getPackageManager().install()
    expect(packageManager).toBe('yarn')
    expect(runYarn).toHaveBeenLastCalledWith(args, { cwd, stdio: 'inherit' })
    await runInstall({ frozen: true, cwd: pathToFileURL(cwd) })
    expect(runYarn).toHaveBeenLastCalledWith(getPackageManager().install({ frozen: true }).args, {
      cwd: pathToFileURL(cwd),
    })
    await runInstall()
    expect(vi.mocked(runYarn).mock.lastCall![0]).toEqual(getPackageManager().install().args)
  })
})
