import { Workspace } from '../Workspace'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import { removeWorkspaceBuild } from '../removeWorkspaceBuild'
import upath from 'upath'
import { vi } from 'vitest'

describe(removeWorkspaceBuild.name, () => {
  let root: string
  let workspace: Workspace
  const finished = () => {
    return upath.join(root, '.dist/libs/a')
  }

  beforeEach(() => {
    root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'remove-build-')))
    workspace = new Workspace({ path: 'libs/a', root, packageJson: { name: 'a' } })
  })
  afterEach(() => {
    vi.restoreAllMocks()
    fs.rmSync(root, { recursive: true, force: true })
  })

  it('should remove the finished build of the workspace from .dist, and no other', async () => {
    fs.mkdirSync(upath.join(finished(), 'lib'), { recursive: true })
    fs.writeFileSync(upath.join(finished(), 'lib/index.js'), '')
    fs.mkdirSync(upath.join(root, '.dist/libs/b'), { recursive: true })
    await removeWorkspaceBuild(root, workspace)
    expect(fs.existsSync(finished())).toBe(false)
    expect(fs.existsSync(upath.join(root, '.dist/libs/b'))).toBe(true)
  })

  it('should do nothing when there is no finished build', async () => {
    await expect(removeWorkspaceBuild(root, workspace)).resolves.toBeUndefined()
  })

  it('should let node try again while a file in it is open elsewhere', async () => {
    const rm = vi.spyOn(fs.promises, 'rm').mockResolvedValue()
    await removeWorkspaceBuild(root, workspace, { attempts: 3, waitMs: 20 })
    expect(rm).toHaveBeenCalledWith(finished(), { recursive: true, force: true, maxRetries: 2, retryDelay: 20 })
    await removeWorkspaceBuild(root, workspace)
    expect(rm).toHaveBeenLastCalledWith(finished(), {
      recursive: true,
      force: true,
      maxRetries: 4,
      retryDelay: 500,
    })
  })

  it('should say which folder could not be removed, and what to do', async () => {
    const busy = Object.assign(new Error('EBUSY: resource busy or locked'), { code: 'EBUSY' })
    vi.spyOn(fs.promises, 'rm').mockRejectedValue(busy)
    const removal = removeWorkspaceBuild(root, workspace)
    await expect(removal).rejects.toThrow(
      'Could not remove the build in .dist/libs/a: EBUSY: resource busy or locked. Another program may have a file in it open: close it, and build again.'
    )
    await expect(removal).rejects.toHaveProperty('cause', busy)
  })
})
