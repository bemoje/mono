import { describe } from 'vitest'
import { it } from 'vitest'
import { treeWatcher } from '../../src/server/treeWatch'

describe(treeWatcher.name, () => {
  it.todo(
    'should give another stamp after a change under the directory, also one removed and made again, not under node_modules'
  )
  it.todo('should tell of a directory that is removed, and then fall silent')
})
