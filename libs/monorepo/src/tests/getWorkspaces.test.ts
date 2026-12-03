// @reads **/package.json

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
  afterAll(() => fixture.cleanup())

  it('should read every workspace matched by the workspaces patterns, sorted by path', () => {
    const workspaces = getWorkspaces(fixture.root)
    expect(workspaces.map((ws) => ws.relativePath)).toEqual(['apps/app', 'libs/a', 'libs/b'])
    expect(workspaces.map((ws) => ws.name)).toEqual(['app', '@fix/a', '@fix/b'])
  })

  it('should leave out a folder whose package.json has no name, and not throw', () => {
    fs.outputJsonSync(upath.join(fixture.root, 'libs/nameless/package.json'), {})
    try {
      expect(getWorkspaces(fixture.root).map((ws) => ws.relativePath)).toEqual(['apps/app', 'libs/a', 'libs/b'])
    } finally {
      fs.removeSync(upath.join(fixture.root, 'libs/nameless'))
    }
  })

  it('should describe a workspace as plain data', () => {
    const a = getWorkspaces(fixture.root).find((ws) => ws.name === '@fix/a')
    expect(a).toEqual({
      name: '@fix/a',
      path: upath.join(fixture.root, 'libs/a'),
      relativePath: 'libs/a',
      origin: 'libs',
      packageJson: fs.readJsonSync(upath.join(fixture.root, 'libs/a/package.json')),
    })
  })

  it('should leave out the repo root and directories without a package.json', () => {
    const paths = getWorkspaces(fixture.root).map((ws) => ws.relativePath)
    expect(paths).not.toContain('')
    expect(paths).not.toContain('libs/not-a-workspace')
  })

  it('should default to the repo that contains the current working directory', () => {
    expect(getWorkspaces().some((ws) => ws.name === '@bemoje/monorepo')).toBe(true)
  })

  it('should read the patterns of the object form of workspaces', () => {
    const other = createFixtureRepo()
    try {
      const packageJsonPath = upath.join(other.root, 'package.json')
      fs.outputJsonSync(packageJsonPath, {
        ...fs.readJsonSync(packageJsonPath),
        workspaces: { packages: ['libs/*'] },
      })
      expect(getWorkspaces(other.root).map((ws) => ws.relativePath)).toEqual(['libs/a', 'libs/b'])
    } finally {
      other.cleanup()
    }
  })

  it('should throw if the root package.json has no workspaces', () => {
    expect(() => getWorkspaces(upath.join(fixture.root, 'libs/a'))).toThrow("missing 'workspaces' field")
  })
})
