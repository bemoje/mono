import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../../../src/repo/workspaces/getRepoRootDirpath'
import { it } from 'vitest'
import repo from '../../../../../repo.config.ts'
import { runKnip } from '../../../src/lib/tools/runKnip'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runNpmBin')

describe(runKnip.name, () => {
  it('should hand knip the config file and the cache directory of repo.config.ts', async () => {
    await runKnip()
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith(
      'knip',
      ['--config', repo.root.knipConfig, '--cache', '--cache-location', repo.root.caches.knip],
      expect.objectContaining({ cwd: getRepoRootDirpath() })
    )
  })
})
