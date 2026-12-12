// @reads **/package.json

import { Workspace } from '../Workspace'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'
import upath from 'upath'

describe(getWorkspaces.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should read every workspace matched by the workspaces patterns, sorted by path', () => {
    const workspaces = getWorkspaces(fixture.root)
    expect(
      workspaces.map((ws) => {
        return ws.path
      })
    ).toEqual(['apps/app', 'libs/a', 'libs/b'])
    expect(
      workspaces.map((ws) => {
        return ws.name
      })
    ).toEqual(['app', '@fix/a', '@fix/b'])
  })

  it('should leave out a folder whose package.json has no name, and not throw', () => {
    fs.outputJsonSync(upath.join(fixture.root, 'libs/nameless/package.json'), {})
    try {
      expect(
        getWorkspaces(fixture.root).map((ws) => {
          return ws.path
        })
      ).toEqual(['apps/app', 'libs/a', 'libs/b'])
    } finally {
      fs.removeSync(upath.join(fixture.root, 'libs/nameless'))
    }
  })

  it('should read each as Workspace.read does', () => {
    const a = getWorkspaces(fixture.root).find((ws) => {
      return ws.name === '@fix/a'
    })
    expect(a).toBeInstanceOf(Workspace)
    expect(a).toEqual(Workspace.read('libs/a', fixture.root))
  })

  it('should leave out the repo root and directories without a package.json', () => {
    const paths = getWorkspaces(fixture.root).map((ws) => {
      return ws.path
    })
    expect(paths).not.toContain('')
    expect(paths).not.toContain('libs/not-a-workspace')
  })

  it('should default to the repo that contains the current working directory', () => {
    expect(
      getWorkspaces().some((ws) => {
        return ws.name === '@bemoje/monorepo'
      })
    ).toBe(true)
  })

  it('should read the patterns of the object form of workspaces', () => {
    const other = createFixtureRepo()
    try {
      const packageJsonPath = upath.join(other.root, 'package.json')
      fs.outputJsonSync(packageJsonPath, {
        ...fs.readJsonSync(packageJsonPath),
        workspaces: { packages: ['libs/*'] },
      })
      expect(
        getWorkspaces(other.root).map((ws) => {
          return ws.path
        })
      ).toEqual(['libs/a', 'libs/b'])
    } finally {
      other.cleanup()
    }
  })

  it('should throw if the root package.json has no workspaces', () => {
    expect(() => {
      return getWorkspaces(upath.join(fixture.root, 'libs/a'))
    }).toThrow("missing 'workspaces' field")
  })
})
