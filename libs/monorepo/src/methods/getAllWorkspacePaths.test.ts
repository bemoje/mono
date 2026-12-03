// @reads **/package.json

import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAllWorkspacePaths } from './getAllWorkspacePaths'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

describe(getAllWorkspacePaths.name, () => {
  it('should return an array of workspace paths', async () => {
    const result = await getAllWorkspacePaths()
    expect(Array.isArray(result)).toBe(true)
    expect(result.length).toBeGreaterThan(0)
  })

  it('should return normalized paths with forward slashes', async () => {
    const result = await getAllWorkspacePaths()
    for (const p of result) {
      expect(p).not.toContain('\\')
    }
  })

  it('should include known workspace directories', async () => {
    const result = await getAllWorkspacePaths()
    const hasLibs = result.some((p) => p.includes('libs/'))
    expect(hasLibs).toBe(true)
  })

  it('should return the same paths from a directory inside the repo', async () => {
    const fromRoot = await getAllWorkspacePaths()
    const cwd = vi.spyOn(process, 'cwd').mockReturnValue(upath.join(process.cwd(), 'libs/monorepo/src'))
    try {
      expect(await getAllWorkspacePaths()).toEqual(fromRoot)
    } finally {
      cwd.mockRestore()
    }
  })
})
