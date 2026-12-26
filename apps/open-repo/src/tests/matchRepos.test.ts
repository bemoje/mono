import { describe } from 'vitest'
import { it } from 'vitest'
import { matchRepos } from '../actions/open/matchRepos'

describe(matchRepos.name, () => {
  it.todo('should give the one repo with the name, also when others have it in theirs')
  it.todo('should give the only repo with the search in its name')
  it.todo('should give all repos with the search in their names, when none or several are named so')
  it.todo('should give none when no name has the search in it')
  it.todo('should match in any case')
  it.todo('should match the name of the folder alone, not the path above it')
})
