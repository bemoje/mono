import { describe } from 'vitest'
import { expect } from 'vitest'
import { knip } from '../knip'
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

describe(knip.name, () => {
  it('should start knip with the arguments of the repo and its cache, in the repo root', async () => {
    await knip()
    const [bin, args, options] = vi.mocked(runNpmBin).mock.lastCall!
    expect(bin).toBe('knip')
    expect(args).toEqual(['--config', 'knip.config.ts', '--cache', '--cache-location', repo.paths.caches.knip])
    expect(options).toEqual({ cwd: getRepoRootDirpath(), stderr: 'inherit', stdout: 'inherit' })
  })

  it('should end with what the tool ends with', async () => {
    vi.mocked(runNpmBin).mockRejectedValueOnce(new Error('failed'))
    await expect(knip()).rejects.toThrow('failed')
  })
})
