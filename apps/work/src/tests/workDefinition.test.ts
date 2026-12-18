import { describe } from 'vitest'
import { it } from 'vitest'
import { readDefinition } from '../works/workDefinition'

describe(readDefinition.name, () => {
  it.skip("should read each subtask's kind, model and gate")
  it.skip('should give every problem of a definition at once')
  it.skip('should refuse a definition out of the order build, review, owner-review, tests, gate, browser-check')
  it.skip('should refuse a model on owner-review and gate and its lack on the others')
  it.skip('should refuse a subtask whose title is still <title>')
})
