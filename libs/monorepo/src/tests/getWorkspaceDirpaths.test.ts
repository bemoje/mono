import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getWorkspaceDirpaths } from '../getWorkspaceDirpaths'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'
import upath from 'upath'

describe(getWorkspaceDirpaths.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should give the folders that the workspaces patterns match, from the repo root, sorted', () => {
    expect(getWorkspaceDirpaths(fixture.root)).toEqual(['apps/app', 'libs/a', 'libs/b'])
  })

  it('should leave out folders without a package.json', () => {
    expect(getWorkspaceDirpaths(fixture.root)).not.toContain('libs/not-a-workspace')
  })

  it.each([['.'], ['./'], ['libs/..']])(
    'should leave out the repo root that a pattern names (%s), without throwing: it is the repo, not a workspace',
    (pattern) => {
      const other = createFixtureRepo()
      try {
        const packageJsonPath = upath.join(other.root, 'package.json')
        fs.outputJsonSync(packageJsonPath, {
          ...fs.readJsonSync(packageJsonPath),
          workspaces: ['libs/*', pattern],
        })
        expect(getWorkspaceDirpaths(other.root)).toEqual(['libs/a', 'libs/b'])
      } finally {
        other.cleanup()
      }
    }
  )

  it('should be where getWorkspaces reads the workspaces', () => {
    expect(
      getWorkspaces(fixture.root).map((ws) => {
        return ws.path
      })
    ).toEqual(getWorkspaceDirpaths(fixture.root))
  })

  it('should read the patterns of the object form of workspaces', () => {
    const other = createFixtureRepo()
    try {
      const packageJsonPath = upath.join(other.root, 'package.json')
      fs.outputJsonSync(packageJsonPath, {
        ...fs.readJsonSync(packageJsonPath),
        workspaces: { packages: ['libs/*'] },
      })
      expect(getWorkspaceDirpaths(other.root)).toEqual(['libs/a', 'libs/b'])
    } finally {
      other.cleanup()
    }
  })

  it('should throw if the root package.json has no workspaces', () => {
    expect(() => {
      return getWorkspaceDirpaths(upath.join(fixture.root, 'libs/a'))
    }).toThrow("missing 'workspaces' field")
  })

  it('should default to the repo that contains the current working directory', () => {
    expect(getWorkspaceDirpaths()).toContain('libs/monorepo')
  })
})
