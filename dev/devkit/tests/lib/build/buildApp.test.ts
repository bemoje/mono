import type { BuildContext } from '../../../src/lib/build/BuildContext'
import { Workspace } from '../../../src/repo/workspaces/Workspace'
import { buildApp } from '../../../src/lib/build/buildApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

const workspace = (name: string, path: string) => {
  return new Workspace({ path, root: '/nowhere', packageJson: { name, private: true } })
}
// Nothing of it is read before the build of a private workspace is skipped
const context = { force: true } as BuildContext

describe('the build of a private workspace', () => {
  it('should be skipped for a private app, also with --force, before anything is read', async () => {
    const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
    expect(await buildApp(workspace('tool', 'apps/tool'), context, log)).toEqual({
      status: 'skipped',
      reason: 'private',
    })
    expect(log.log).toHaveBeenCalledWith(expect.stringContaining('tool is private: it is not published'))
  })
})
