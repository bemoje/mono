import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAppBundleImportProblems } from '../../../src/lib/build/getAppBundleImportProblems'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/workspaces/getWorkspaces')
vi.mocked(getWorkspaces).mockReturnValue([createTestWorkspace('@fix/a', 'libs/a')])

describe(getAppBundleImportProblems.name, () => {
  it('should name a workspace the bundle imports, and a package the published package.json does not list', () => {
    expect(
      getAppBundleImportProblems({
        imported: ['@fix/a', 'ext-one', 'peer', 'optional', 'unlisted'],
        packageJson: { dependencies: { 'ext-one': '^1.0.0' }, peerDependencies: { peer: '*' } },
        optionalImports: ['optional'],
      })
    ).toEqual({ notBundled: ['@fix/a'], unlisted: ['unlisted'] })
  })

  it('should name a package that is only a property of every object as unlisted', () => {
    const packageJson = { dependencies: {}, peerDependencies: {} }
    expect(getAppBundleImportProblems({ imported: ['constructor'], packageJson }).unlisted).toEqual([
      'constructor',
    ])
  })

  it('should find nothing wrong with a bundle that imports only what is listed', () => {
    expect(getAppBundleImportProblems({ imported: [], packageJson: {} })).toEqual({
      notBundled: [],
      unlisted: [],
    })
    expect(getAppBundleImportProblems({ imported: ['x'], packageJson: {} }).unlisted).toEqual(['x'])
  })
})
