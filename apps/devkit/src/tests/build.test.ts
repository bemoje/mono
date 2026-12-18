import { Workspace } from '@bemoje/monorepo/Workspace'
import { buildApp } from '../commands/build_app'
import { buildLib } from '../commands/build_lib'
import { builderOf } from '../commands/build'
import { checkBuildable } from '../commands/build'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const workspace = (name: string, path: string) => {
  return new Workspace({ path, root: '/repo', packageJson: { name } })
}
const lib = workspace('@fix/array', 'libs/array')
const app = workspace('@fix/devkit', 'apps/devkit')
const scripts = workspace('scripts', 'scripts')

describe(builderOf.name, () => {
  it('should give buildLib for a lib and buildApp for an app', () => {
    expect(builderOf(lib)).toBe(buildLib)
    expect(builderOf(app)).toBe(buildApp)
  })

  it('should refuse a workspace that is neither', () => {
    expect(() => {
      return builderOf(scripts)
    }).toThrow('scripts is neither a lib nor an app: it is not built')
  })
})

describe(checkBuildable.name, () => {
  it('should take libs and apps', () => {
    expect(() => {
      return checkBuildable([lib, app])
    }).not.toThrow()
  })

  it('should name each workspace that is neither a lib nor an app', () => {
    expect(() => {
      return checkBuildable([lib, scripts, workspace('x', 'tools/x')])
    }).toThrow(
      'scripts is neither a lib nor an app: it is not built\ntools/x is neither a lib nor an app: it is not built'
    )
  })
})
