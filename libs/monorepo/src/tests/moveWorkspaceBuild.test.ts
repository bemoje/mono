import { Workspace } from '../Workspace'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { moveWorkspaceBuild } from '../moveWorkspaceBuild'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

// An error as node gives it when a folder cannot be renamed
const fsError = (code: string) => {
  return Object.assign(new Error(`${code}: operation failed`), { code })
}

describe(moveWorkspaceBuild.name, () => {
  let root: string
  let workspace: Workspace
  const absoluteBuilt = () => {
    return workspace.absolute(workspace.buildDir)
  }
  const absoluteFinished = () => {
    return workspace.absolute(workspace.distDir)
  }

  beforeEach(() => {
    root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'move-workspace-build-')))
    workspace = new Workspace({ path: 'libs/a', root, packageJson: { name: 'a' } })
    fs.outputJsonSync(upath.join(absoluteBuilt(), 'package.json'), { name: 'a' })
    fs.outputFileSync(upath.join(absoluteBuilt(), 'lib/index.js'), 'export {}\n')
  })
  afterEach(() => {
    vi.restoreAllMocks()
    fs.removeSync(root)
  })

  it('should move the dist folder of the workspace to .dist, and give where it is now', async () => {
    expect(await moveWorkspaceBuild(root, workspace)).toBe('.dist/libs/a')
    expect(fs.readJsonSync(upath.join(absoluteFinished(), 'package.json'))).toEqual({ name: 'a' })
    expect(fs.existsSync(upath.join(absoluteFinished(), 'lib/index.js'))).toBe(true)
    expect(fs.existsSync(absoluteBuilt())).toBe(false)
  })

  it('should replace a build that is in .dist already', async () => {
    fs.outputFileSync(upath.join(absoluteFinished(), 'old.js'), 'old\n')
    await moveWorkspaceBuild(root, workspace)
    expect(fs.existsSync(upath.join(absoluteFinished(), 'old.js'))).toBe(false)
    expect(fs.existsSync(upath.join(absoluteFinished(), 'package.json'))).toBe(true)
  })

  it('should try again when another program holds a file in a folder open, and then move it', async () => {
    const move = fs.move
    const spy = vi
      .spyOn(fs, 'move')
      .mockRejectedValueOnce(fsError('EPERM'))
      .mockRejectedValueOnce(fsError('EBUSY'))
      .mockRejectedValueOnce(fsError('ENOTEMPTY'))
      .mockRejectedValueOnce(fsError('EACCES'))
      .mockImplementation(move)
    expect(await moveWorkspaceBuild(root, workspace, { attempts: 5, waitMs: 1 })).toBe('.dist/libs/a')
    expect(spy).toHaveBeenCalledTimes(5)
    expect(fs.existsSync(upath.join(absoluteFinished(), 'package.json'))).toBe(true)
  })

  it('should give up after the last attempt, say why and what to do, and leave the build where it was', async () => {
    const spy = vi.spyOn(fs, 'move').mockRejectedValue(fsError('EPERM'))
    await expect(moveWorkspaceBuild(root, workspace, { attempts: 3, waitMs: 1 })).rejects.toThrow(
      'Could not move the build from libs/a/dist to .dist/libs/a in 3 attempts: EPERM: operation failed. Another program may have a file in one of the folders open: close it, and build again.'
    )
    expect(spy).toHaveBeenCalledTimes(3)
    expect(fs.existsSync(upath.join(absoluteBuilt(), 'package.json'))).toBe(true)
  })

  it('should not try again when the error is of another kind', async () => {
    fs.removeSync(absoluteBuilt())
    const spy = vi.spyOn(fs, 'move')
    await expect(moveWorkspaceBuild(root, workspace, { attempts: 3, waitMs: 1 })).rejects.toThrow(
      'Could not move the build from libs/a/dist to .dist/libs/a: ENOENT'
    )
    expect(spy).toHaveBeenCalledTimes(1)
  })
})
