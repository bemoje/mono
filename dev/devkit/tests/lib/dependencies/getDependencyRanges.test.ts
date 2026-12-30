import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getDependencyRanges } from '../../../src/lib/dependencies/getDependencyRanges'
import { getRepoRootDirpath } from '../../../src/repo/workspaces/getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'

describe(getDependencyRanges.name, () => {
  it('should list the ranges of the root and of a workspace, by field, and no peer range', () => {
    const ranges = getDependencyRanges()
    const root = fs.readJsonSync(upath.join(getRepoRootDirpath(), 'package.json'))
    const [name, range] = Object.entries<string>(root.devDependencies)[0]
    expect(ranges).toContainEqual({ workspace: root.name, field: 'devDependencies', name, range })
    expect(
      ranges.some(({ workspace }) => {
        return workspace === '@bemoje/devkit'
      })
    ).toBe(true)
    expect(
      ranges.every(({ field }) => {
        return field !== ('peerDependencies' as string)
      })
    ).toBe(true)
  })
})
