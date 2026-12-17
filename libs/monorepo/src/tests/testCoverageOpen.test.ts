import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import repo from '../../../../repo.config.ts'
import { runPwshCommand } from '@bemoje/run/runPwshCommand'
import { testCoverageOpen } from '../testCoverageOpen'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runPwshCommand', () => {
  return {
    runPwshCommand: vi.fn(async () => {
      return { exitCode: 0 }
    }),
  }
})

describe(testCoverageOpen.name, () => {
  it('should open the report under repo.paths.coverage, in the repo root', async () => {
    await testCoverageOpen()
    expect(runPwshCommand).toHaveBeenLastCalledWith(
      'Start-Process $args[0]',
      [`${repo.paths.coverage}/index.html`],
      { cwd: getRepoRootDirpath() }
    )
  })

  it('should pass its options on', async () => {
    await testCoverageOpen({ cwd: 'elsewhere' })
    expect(runPwshCommand).toHaveBeenLastCalledWith(
      'Start-Process $args[0]',
      [`${repo.paths.coverage}/index.html`],
      { cwd: 'elsewhere' }
    )
  })
})
