import type { Workspace } from '../workspace/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAppBundleImportProblems } from './getAppBundleImportProblems'
import { it } from 'vitest'

const workspaces: Workspace[] = [
  { name: '@fix/a', path: '/repo/libs/a', relativePath: 'libs/a', origin: 'libs', packageJson: {} },
]

describe(getAppBundleImportProblems.name, () => {
  it('should name a workspace the bundle imports, and a package the published package.json does not list', () => {
    expect(
      getAppBundleImportProblems({
        imported: ['@fix/a', 'ext-one', 'peer', 'optional', 'unlisted'],
        workspaces,
        packageJson: { dependencies: { 'ext-one': '^1.0.0' }, peerDependencies: { peer: '*' } },
        optionalImports: ['optional'],
      })
    ).toEqual({ notBundled: ['@fix/a'], unlisted: ['unlisted'] })
  })

  it('should find nothing wrong with a bundle that imports only what is listed', () => {
    expect(getAppBundleImportProblems({ imported: [], workspaces, packageJson: {} })).toEqual({
      notBundled: [],
      unlisted: [],
    })
    expect(getAppBundleImportProblems({ imported: ['x'], workspaces, packageJson: {} }).unlisted).toEqual(['x'])
  })
})
