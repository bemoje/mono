import { describe } from 'vitest'
import { it } from 'vitest'
import { openRepo } from '../actions/open/openRepo'

describe(openRepo.name, () => {
  it.todo('should open the repo that the search picks, without the prompt')
  it.todo('should open the prompt with every repo when there is no search')
  it.todo('should open the prompt with the search typed when several repos match')
  it.todo('should say that no repo matches, and open the prompt empty')
  it.todo('should say to run orepo config edit, with an example, for no repoGlobs')
  it.todo('should say so when no folder matches the globs')
  it.todo('should open nothing when the prompt is cancelled')
})
