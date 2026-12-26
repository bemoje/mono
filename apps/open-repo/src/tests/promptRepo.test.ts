import { describe } from 'vitest'
import { it } from 'vitest'
import { promptRepo } from '../actions/open/promptRepo'

describe(promptRepo.name, () => {
  it.todo('should list by name, with the path as the hint')
  it.todo('should show the paths of repos of the same name')
  it.todo('should start with the search typed')
  it.todo('should narrow by the name alone, not by the path')
  it.todo('should give the folder chosen, and undefined when cancelled')
  it.todo('should stay open, with what to do, for enter when no repo matches what is typed')
})
