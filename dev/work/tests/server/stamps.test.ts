import { describe } from 'vitest'
import { it } from 'vitest'
import { fingerprint } from '../../src/server/stamps'
import { refsStamp } from '../../src/server/stamps'

describe(refsStamp.name, () => {
  it.todo('should give another stamp when a branch moves, also with the refs packed')
})

describe(fingerprint.name, () => {
  it.todo('should be another once a file is replaced by one of the same size and time')
})
