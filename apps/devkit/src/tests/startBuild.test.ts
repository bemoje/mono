import type { BuildRecord } from '@bemoje/monorepo/BuildRecord'
import { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceLog } from '../lib/workspaceLog'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { it } from 'vitest'
import { skipUnneededBuild } from '../lib/startBuild'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getPublishedVersion', () => {
  return { getPublishedVersion: vi.fn() }
})

describe(skipUnneededBuild.name, () => {
  const workspace = new Workspace({
    path: 'libs/a',
    root: 'C:/repo',
    packageJson: { name: '@x/a', version: '1.0.0' },
  })
  const notCurrent = {
    isCurrent: () => {
      return false
    },
  } as unknown as BuildRecord
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each(['lib', 'app'] as const)('should skip a %s whose version is on npm in CI', async (kind) => {
    vi.stubEnv('CI', 'true')
    vi.mocked(getPublishedVersion).mockResolvedValue('1.0.0')
    const log = { log: vi.fn() } as unknown as WorkspaceLog
    const outcome = await skipUnneededBuild(kind, workspace, { force: false }, notCurrent, log)
    expect(outcome).toEqual({ status: 'skipped', reason: 'version already on npm' })
  })

  it('should skip a build only when it is current and not forced', async () => {
    vi.stubEnv('CI', '')
    const log = { log: vi.fn() } as unknown as WorkspaceLog
    const current = {
      isCurrent: () => {
        return true
      },
    } as unknown as BuildRecord
    expect(await skipUnneededBuild('lib', workspace, { force: false }, current, log)).toEqual({
      status: 'skipped',
      reason: 'dist is current',
    })
    expect(await skipUnneededBuild('lib', workspace, { force: true }, current, log)).toBeUndefined()
    expect(await skipUnneededBuild('lib', workspace, { force: false }, notCurrent, log)).toBeUndefined()
  })
})
