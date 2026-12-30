import type { BuildRecord } from '../../../src/lib/build/BuildRecord'
import { Workspace } from '../../../src/repo/workspaces/Workspace'
import type { WorkspaceLog } from '../../../src/lib/WorkspaceLog'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPublishedVersion } from '../../../src/repo/packages/getPublishedVersion'
import { it } from 'vitest'
import { skipUnneededBuild } from '../../../src/lib/build/skipUnneededBuild'
import { vi } from 'vitest'

vi.mock('../../../src/repo/packages/getPublishedVersion', () => {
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

  it('should skip a build whose version is on npm in CI', async () => {
    vi.stubEnv('CI', 'true')
    vi.mocked(getPublishedVersion).mockResolvedValue('1.0.0')
    const log = { log: vi.fn() } as unknown as WorkspaceLog
    const outcome = await skipUnneededBuild(workspace, { force: false }, notCurrent, log)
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
    expect(await skipUnneededBuild(workspace, { force: false }, current, log)).toEqual({
      status: 'skipped',
      reason: 'dist is current',
    })
    expect(await skipUnneededBuild(workspace, { force: true }, current, log)).toBeUndefined()
    expect(await skipUnneededBuild(workspace, { force: false }, notCurrent, log)).toBeUndefined()
  })
})
