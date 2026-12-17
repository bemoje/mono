import { describe } from 'vitest'
import { it } from 'vitest'

// Not `getWorkspaces.name`: the memoized function is named `memoizedFn`
describe('getWorkspaces', () => {
  it.todo('should read the workspaces once for each repo root')
})
