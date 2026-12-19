import { getChangesetStatus } from '../getChangesetStatus'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(getChangesetStatus.name, () => {
  it.todo('should say NEEDS A CHANGESET for a workspace changed since its last release with no changeset')
  it.todo('should say ok: changeset for a workspace changed with a changeset')
  it.todo('should say ok: bumped by hand for a workspace whose version was raised by hand')
  it.todo('should say DOUBLE BUMP for a workspace with a changeset and a version raised by hand')
})
