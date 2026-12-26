import { describe } from 'vitest'
import { it } from 'vitest'
import { findRepos } from '../actions/open/findRepos'

describe(findRepos.name, () => {
  it.todo('should give every folder that the globs match, with or without a .git, and no file')
  it.todo('should leave out a folder inside another one that matched')
  it.todo('should sort by name, not by path')
  it.todo('should take ~ at the start of a glob for the home folder, also one with glob syntax in its path')
  it.todo('should leave ~ elsewhere, as in ~name, as it is')
  it.todo('should give none for no globs')
})
