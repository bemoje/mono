import { describe } from 'vitest'
import { it } from 'vitest'
import { isGitRoot } from '../../src/util/isGitRoot'

describe(isGitRoot.name, () => {
  it.todo('should be true for a directory with a .git folder or a .git file, and false below it')
})
