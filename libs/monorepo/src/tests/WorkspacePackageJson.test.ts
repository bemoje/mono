import type { WorkspacePackageJson } from '../types/WorkspacePackageJson'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

// What the type takes is checked by the compiler (yarn typecheck): each @ts-expect-error fails it when the line compiles
describe('WorkspacePackageJson', () => {
  it('should take the settings of devkit and any other field of a package.json', () => {
    const lib: WorkspacePackageJson = { name: '@fix/a', version: '1.0.0', devkit: { platform: 'neutral' } }
    const app: WorkspacePackageJson = {
      name: 'app',
      preferGlobal: true,
      custom: { any: ['json'] },
      devkit: { build: { bundleDependencies: true, external: ['a'], optionalImport: ['b'], copy: ['c.json'] } },
    }
    expect(lib.devkit?.platform).toBe('neutral')
    expect(app.devkit?.build?.copy).toEqual(['c.json'])
  })

  it('should not take a platform that is not one, or a setting that devkit does not know', () => {
    const wrong: WorkspacePackageJson[] = [
      // @ts-expect-error -- not a platform
      { name: 'a', devkit: { platform: 'browser' } },
      // @ts-expect-error -- not a key of devkit.build
      { name: 'a', devkit: { build: { minify: true } } },
      // @ts-expect-error -- not a key of devkit
      { name: 'a', devkit: { publish: true } },
      // @ts-expect-error -- a list of strings
      { name: 'a', devkit: { build: { external: 'a' } } },
    ]
    expect(wrong).toHaveLength(4)
  })
})
