import { changesetVersionAction } from '../commands/changeset'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(changesetVersionAction.name, () => {
  it.todo('should refuse on a DOUBLE BUMP without running changeset version')
  it.todo('should set the exit code from the changeset CLI')
  it.todo('should set the exit code from the install')
})
