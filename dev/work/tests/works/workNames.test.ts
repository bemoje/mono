import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { numberOfHandle } from '../../src/works/workNames'
import { workLineOf } from '../../src/works/workNames'

describe(numberOfHandle.name, () => {
  it('reads the number of a handle, and none of what is no handle', () => {
    expect([numberOfHandle('w-12-x-y'), numberOfHandle('w-x'), numberOfHandle('w-0-x')]).toEqual([
      12,
      undefined,
      undefined,
    ])
  })
})

describe(workLineOf.name, () => {
  it('reads a whole line that names a work with its role, and nothing of a mention in a sentence', () => {
    expect(workLineOf('Do it.\nWork: w-3-a.reviewer\n')).toEqual({ handle: 'w-3-a', role: 'reviewer' })
    expect(workLineOf('see Work: w-3-a for more')).toBeUndefined()
    expect(workLineOf('Work: laws')).toBeUndefined()
  })
})
