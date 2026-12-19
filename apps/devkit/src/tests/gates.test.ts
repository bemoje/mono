import { describe } from 'vitest'
import { it } from 'vitest'

describe('the gates of package.json', () => {
  it.todo('should name the steps of precommit, prepush and prepublish in order')
  it.todo('should make each step of a gate a command of cli')
  it.todo('should end each gate with yarn work gate-passed and its own name')
  it.todo('should make prepush cover the steps of precommit')
  it.todo('should make prepublish cover the steps of prepush')
})
