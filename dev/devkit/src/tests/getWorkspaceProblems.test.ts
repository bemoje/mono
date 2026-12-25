import { describe } from 'vitest'
import { getWorkspaceProblems } from '../repo/workspaces/getWorkspaceProblems'
import { it } from 'vitest'

describe(getWorkspaceProblems.name, () => {
  it.todo('should name each workspace of dev/ whose package.json does not say "private": true')
  it.todo('should leave out a private workspace of dev/, and a lib or an app that is private or not')
})
