import { describe } from 'vitest'
import { expect } from 'vitest'
import { eslint } from '../eslint'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import repo from '../../../../repo.config.ts'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(async () => {
      return { exitCode: 0 }
    }),
  }
})

describe(eslint.name, () => {
  it('should start eslint with the arguments of the repo and its cache, in the repo root', async () => {
    await eslint()
    const [bin, args, options] = vi.mocked(runNpmBin).mock.lastCall!
    expect(bin).toBe('eslint')
    expect(args).toEqual([
      '--cache',
      '--cache-strategy',
      'content',
      '--cache-location',
      `${repo.paths.caches.eslint}/.eslintcache`,
      '--fix',
    ])
    expect(options).toEqual({ cwd: getRepoRootDirpath(), stderr: 'inherit', stdout: 'inherit' })
  })

  it('should end with what the tool ends with', async () => {
    vi.mocked(runNpmBin).mockRejectedValueOnce(new Error('failed'))
    await expect(eslint()).rejects.toThrow('failed')
  })
})
