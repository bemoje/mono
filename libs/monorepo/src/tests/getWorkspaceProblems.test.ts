import { afterAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getWorkspaceProblems } from '../getWorkspaceProblems'
import { it } from 'vitest'
import upath from 'upath'

describe(getWorkspaceProblems.name, () => {
  const fixture = createFixtureRepo()
  afterAll(() => {
    return fixture.cleanup()
  })
  const withPatterns = (workspaces: unknown) => {
    const packageJsonPath = upath.join(fixture.root, 'package.json')
    fs.outputJsonSync(packageJsonPath, { ...fs.readJsonSync(packageJsonPath), workspaces })
    return getWorkspaceProblems(fixture.root)
  }

  it('should find nothing in patterns that name workspaces, or in no patterns', () => {
    expect(withPatterns(['libs/*', 'apps/*'])).toEqual([])
    expect(withPatterns(undefined)).toEqual([])
  })

  it('should name each pattern that names the repo root, which getWorkspaceDirpaths leaves out', () => {
    expect(withPatterns(['libs/*', '.', 'libs/..'])).toEqual(
      ['.', 'libs/..'].map((pattern) => {
        return {
          file: 'package.json',
          key: 'workspaces',
          message: `package.json: workspaces: "${pattern}" names the repo root, which is the repo and not one of its workspaces, so it is left out. yarn makes the root a workspace by itself: the pattern changes nothing for yarn, and can be taken out.`,
        }
      })
    )
  })

  it('should name each workspace whose package.json has no name, which getWorkspaces leaves out', () => {
    withPatterns(['libs/*', 'apps/*'])
    fs.outputJsonSync(upath.join(fixture.root, 'libs/nameless/package.json'), { version: '1.0.0' })
    try {
      expect(getWorkspaceProblems(fixture.root)).toEqual([
        {
          file: 'libs/nameless/package.json',
          key: 'name',
          message:
            'libs/nameless/package.json: it has no name, so the folder is no workspace to devkit, which leaves it out. yarn and npm want a name too.',
        },
      ])
    } finally {
      fs.removeSync(upath.join(fixture.root, 'libs/nameless'))
    }
  })
})
