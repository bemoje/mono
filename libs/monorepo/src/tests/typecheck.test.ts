import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import { runYarn } from '@bemoje/run/runYarn'
import { typecheck } from '../typecheck'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runYarn', () => {
  return {
    runYarn: vi.fn(async () => {
      return { exitCode: 0 }
    }),
  }
})

describe(typecheck.name, () => {
  it('should start vue-tsc with the arguments of the repo, in the repo root', async () => {
    await typecheck()
    expect(runYarn).toHaveBeenLastCalledWith(['vue-tsc', '-p', 'tsconfig.json', '--noEmit'], {
      cwd: getRepoRootDirpath(),
      stderr: 'inherit',
      stdout: 'inherit',
    })
  })

  it('should end with what the tool ends with', async () => {
    vi.mocked(runYarn).mockRejectedValueOnce(new Error('failed'))
    await expect(typecheck()).rejects.toThrow('failed')
  })
})
