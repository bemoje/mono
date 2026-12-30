import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runYarn } from '@bemoje/run/runYarn'
import { typecheckRepo } from '../../../src/lib/tools/typecheckRepo'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runYarn')
// Two projects and another checker than the repo's, so that what is run can only be read from the config
vi.mock('../../../../../repo.config.ts', async (importOriginal) => {
  const { default: repo } = await importOriginal<typeof import('../../../../../repo.config.ts')>()
  const typescript = { checker: 'tsc', projects: ['a.json', 'b.json'] }
  return { default: { ...repo, tools: { ...repo.tools, typescript } } }
})

describe(typecheckRepo.name, () => {
  beforeEach(() => {
    vi.mocked(runYarn).mockReset()
  })

  it('should run the checker of tools.typescript once for each of its projects', async () => {
    await typecheckRepo()
    expect(
      vi.mocked(runYarn).mock.calls.map(([args]) => {
        return args
      })
    ).toEqual([
      ['tsc', '-p', 'a.json', '--noEmit'],
      ['tsc', '-p', 'b.json', '--noEmit'],
    ])
  })

  it('should stop at the first project that fails', async () => {
    vi.mocked(runYarn).mockRejectedValueOnce(new Error('type errors'))
    await expect(typecheckRepo()).rejects.toThrow('type errors')
    expect(runYarn).toHaveBeenCalledOnce()
  })
})
