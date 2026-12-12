import type { BuildContext } from '../lib/buildWorkspaces'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { buildApp } from '../commands/build_app'
import { buildLib } from '../commands/build_lib'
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
  it('should be skipped for an app (the playground), also with --force, before anything is read', async () => {
    const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
    expect(await buildApp(workspace('playground', 'apps/playground'), context, log)).toEqual({
      status: 'skipped',
      reason: 'private',
    })
    expect(log.log).toHaveBeenCalledWith(expect.stringContaining('playground is private: it is not published'))
  })

  it('should be skipped for a lib like for an app', async () => {
    const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
    expect(await buildLib(workspace('@fix/new', 'libs/new'), context, log)).toEqual({
      status: 'skipped',
      reason: 'private',
    })
  })
})
