import type { BuildRecord } from '@bemoje/monorepo/createBuildRecord'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceLog } from './workspaceLog'
import { afterEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { it } from 'vitest'
import { skipUnneededBuild } from './startBuild'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getPublishedVersion', () => {
  return { getPublishedVersion: vi.fn() }
})

describe(skipUnneededBuild.name, () => {
  const workspace = {
    name: '@x/a',
    path: 'C:/repo/libs/a',
    relativePath: 'libs/a',
    origin: 'libs',
    packageJson: { name: '@x/a', version: '1.0.0' },
  } as Workspace
  const notCurrent = { isCurrent: () => false } as unknown as BuildRecord
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each(['lib', 'app'] as const)(
    'should skip a %s whose version is on npm in CI, and say so in green, as for the other kind',
    async (kind) => {
      vi.stubEnv('CI', 'true')
      vi.mocked(getPublishedVersion).mockResolvedValue('1.0.0')
      const log = { log: vi.fn() } as unknown as WorkspaceLog
      const outcome = await skipUnneededBuild(
        kind,
        workspace,
        { rootDirpath: 'C:/repo', force: false },
        notCurrent,
        log
      )
      expect(outcome).toEqual({ status: 'skipped', reason: 'version already on npm' })
      expect(log.log).toHaveBeenCalledWith(
        colors.green('Package @x/a@1.0.0 is already published. Skipping build.')
      )
    }
  )
})
