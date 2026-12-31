import { describe } from 'vitest'
import { enterRepoRoot } from '../../src/lib/enterRepoRoot'
import { it } from 'vitest'

describe(enterRepoRoot.name, () => {
  it.todo('should enter the root of the repo as it is written on disk, and return it')
  it.todo('should keep in INIT_CWD where it was started, unless that is set')
  it.todo('should change nothing and return undefined outside a repo')
  it.todo('should throw what is no missing repo')
})
