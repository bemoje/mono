// @reads **/package.json

import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAllWorkspacePackageJsons } from './getAllWorkspacePackageJsons'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

describe(getAllWorkspacePackageJsons.name, () => {
  it('should return an array of package.json objects', async () => {
    const result = await getAllWorkspacePackageJsons()
    expect(Array.isArray(result)).toBe(true)
    expect(result.length).toBeGreaterThan(0)
  })

  it('should return objects with a name property', async () => {
    const result = await getAllWorkspacePackageJsons()
    for (const pkg of result) {
      expect(pkg.name).toBeDefined()
      expect(typeof pkg.name).toBe('string')
    }
  })

  it('should read the same files from a directory inside the repo', async () => {
    const fromRoot = await getAllWorkspacePackageJsons()
    const cwd = vi.spyOn(process, 'cwd').mockReturnValue(upath.join(process.cwd(), 'libs/monorepo/src'))
    try {
      expect(await getAllWorkspacePackageJsons()).toEqual(fromRoot)
    } finally {
      cwd.mockRestore()
    }
  })
})
