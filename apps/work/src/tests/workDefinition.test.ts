import { describe } from 'vitest'
import { it } from 'vitest'
import { readDefinition } from '../works/workDefinition'

describe(readDefinition.name, () => {
  it.todo("should read each subtask's kind, model and gate")
  it.todo('should refuse a definition out of the order build, review, owner-review, tests, gate, browser-check')
})
