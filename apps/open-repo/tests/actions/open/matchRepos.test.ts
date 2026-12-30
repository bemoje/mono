import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matchRepos } from '../../../src/actions/open/matchRepos'

describe(matchRepos.name, () => {
  it('should give the one repo with the name, also when others have it in theirs', () => {
    expect(matchRepos(['/r/monorepo', '/r/mono', '/r/old-mono'], 'mono')).toEqual(['/r/mono'])
  })

  it('should give the only repo with the search in its name', () => {
    expect(matchRepos(['/r/bfind', '/r/monorepo'], 'ono')).toEqual(['/r/monorepo'])
  })

  it('should give all repos with the search in their names, when none or several are named so', () => {
    const noneNamed = ['/r/monorepo', '/r/old-mono']
    expect(matchRepos([...noneNamed, '/r/bfind'], 'mono')).toEqual(noneNamed)
    const severalNamed = ['/a/mono', '/b/mono', '/r/monorepo']
    expect(matchRepos(severalNamed, 'mono')).toEqual(severalNamed)
  })

  it('should give none when no name has the search in it', () => {
    expect(matchRepos(['/r/mono'], 'monorepo')).toEqual([])
    expect(matchRepos([], 'mono')).toEqual([])
  })

  it('should match in any case', () => {
    expect(matchRepos(['/r/Mono', '/r/monorepo'], 'MONO')).toEqual(['/r/Mono'])
    expect(matchRepos(['/r/MonoRepo'], 'orep')).toEqual(['/r/MonoRepo'])
  })

  it('should match the name of the directory alone, not the path above it', () => {
    expect(matchRepos(['/mono/bfind'], 'mono')).toEqual([])
  })
})
