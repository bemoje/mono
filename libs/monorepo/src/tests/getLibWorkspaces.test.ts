// @reads **/package.json

import { afterAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLibWorkspaces } from '../getLibWorkspaces'
import { it } from 'vitest'

describe(getLibWorkspaces.name, () => {
  const fixture = createFixtureRepo()
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should be the workspaces in libs, and only those with a package.json', () => {
    expect(
      getLibWorkspaces(fixture.root).map((workspace) => {
        return workspace.path
      })
    ).toEqual(['libs/a', 'libs/b'])
  })

  it('should default to the repo of the current working directory', () => {
    expect(
      getLibWorkspaces().map((workspace) => {
        return workspace.name
      })
    ).toContain('@bemoje/monorepo')
  })
})
