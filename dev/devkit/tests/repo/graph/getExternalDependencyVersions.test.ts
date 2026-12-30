import type { GraphModule } from '../../../src/repo/graph/GraphModule'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getExternalDependencyVersions } from '../../../src/repo/graph/getExternalDependencyVersions'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), readJsonSync: vi.fn() } }
})
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

describe(getExternalDependencyVersions.name, () => {
  it('should give also a package that is named as a property of every object', () => {
    vi.mocked(fs.readJsonSync).mockReturnValue({ version: '1.0.0', types: 'x.d.ts' })
    const imported = { kind: 'external', name: 'constructor', resolved: 'node_modules/constructor/index.js' }
    const modules = [{ dependencies: [imported] }] as unknown as GraphModule[]
    expect(getExternalDependencyVersions(modules)).toEqual({ constructor: '^1.0.0' })
  })
})
