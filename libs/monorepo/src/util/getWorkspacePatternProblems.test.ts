import { afterAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getWorkspacePatternProblems } from './getWorkspacePatternProblems'
import { it } from 'vitest'
import upath from 'upath'

describe(getWorkspacePatternProblems.name, () => {
  const fixture = createFixtureRepo()
  afterAll(() => fixture.cleanup())
  const withPatterns = (workspaces: unknown) => {
    const packageJsonPath = upath.join(fixture.root, 'package.json')
    fs.outputJsonSync(packageJsonPath, { ...fs.readJsonSync(packageJsonPath), workspaces })
    return getWorkspacePatternProblems(fixture.root)
  }

  it('should find nothing in patterns that name workspaces, or in no patterns', () => {
    expect(withPatterns(['libs/*', 'apps/*'])).toEqual([])
    expect(withPatterns(undefined)).toEqual([])
  })

  it('should name each pattern that names the repo root, which getWorkspaceDirpaths leaves out', () => {
    expect(withPatterns(['libs/*', '.', 'libs/..'])).toEqual(
      ['.', 'libs/..'].map((pattern) => ({
        file: 'package.json',
        key: 'workspaces',
        message: `package.json: workspaces: "${pattern}" names the repo root, which is the repo and not one of its workspaces, so it is left out. yarn makes the root a workspace by itself: the pattern changes nothing for yarn, and can be taken out.`,
      }))
    )
  })
})
