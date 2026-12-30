import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findRepos } from '../../../src/actions/open/findRepos'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import upath from 'upath'
import { vi } from 'vitest'

// The brackets and braces are glob syntax, and characters of a directory name on every system
const HOME = 'home[1]{a,b}(x)'
const root = makeTempDir([
  'repos/plain',
  'repos/with-git/.git',
  'repos/outer/inner',
  'b/alpha',
  'a/beta',
  `${HOME}/repos/mono`,
  `${HOME}name/repos/other`,
  'mid/~/repo',
])
fs.writeFileSync(upath.join(root, 'repos/file.txt'), '')

/** The paths of these directories of the temp directory, as findRepos gives them. */
function inRoot(...directories: string[]): string[] {
  return directories.map((directory) => {
    return upath.join(root, directory)
  })
}

describe(findRepos.name, () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('should give every directory that the globs match, with or without a .git, and no file', () => {
    expect(findRepos([`${root}/repos/*`])).toEqual(inRoot('repos/outer', 'repos/plain', 'repos/with-git'))
  })

  it('should leave out a directory inside another one that matched', () => {
    expect(findRepos([`${root}/repos/outer/*`, `${root}/repos/outer`])).toEqual(inRoot('repos/outer'))
  })

  it('should sort by name, not by path', () => {
    expect(findRepos([`${root}/a/*`, `${root}/b/*`])).toEqual(inRoot('b/alpha', 'a/beta'))
  })

  it('should take ~ at the start of a glob for the home directory, also one with glob syntax in its path', () => {
    vi.stubEnv('HOME', upath.join(root, HOME))
    expect(findRepos(['~/repos/*'])).toEqual(inRoot(`${HOME}/repos/mono`))
    expect(findRepos(['~'])).toEqual(inRoot(HOME))
  })

  it('should leave ~ elsewhere, as in ~name, as it is', () => {
    vi.stubEnv('HOME', upath.join(root, HOME))
    // Expanded, it would be the directory whose name is that of the home directory and "name"
    expect(findRepos(['~name/repos/*'])).toEqual([])
    expect(findRepos([`${root}/mid/~/*`])).toEqual(inRoot('mid/~/repo'))
  })

  it('should give none for no globs', () => {
    expect(findRepos([])).toEqual([])
  })
})
