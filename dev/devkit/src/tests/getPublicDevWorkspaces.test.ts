import { describe } from 'vitest'
import { getPublicDevWorkspaces } from '../repo/workspaces/getPublicDevWorkspaces'
import { it } from 'vitest'

describe(getPublicDevWorkspaces.name, () => {
  it.todo('should give each workspace of dev/ whose package.json does not say "private": true')
  it.todo('should leave out a private workspace of dev/, and a lib or an app that is private or not')
})
