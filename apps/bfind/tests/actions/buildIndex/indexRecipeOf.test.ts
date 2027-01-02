import { Command } from '@bemoje/cli/Command'
import { INDEX_VERSION } from '../../../src/indexStore/INDEX_VERSION'
import { addIndexOptions } from '../../../src/actions/buildIndex/addIndexOptions'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { indexRecipeOf } from '../../../src/actions/buildIndex/indexRecipeOf'
import { isWindows } from '@bemoje/os/isWindows'
import { it } from 'vitest'
import upath from 'upath'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

describe(indexRecipeOf.name, () => {
  const cmd = addIndexOptions(new Command('index'))
  const recipeOf = (...argv: string[]) => {
    return indexRecipeOf({ cmd, argv })
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should make a relative include absolute, add it to the home directory, and leave an absolute one as written', () => {
    vi.spyOn(process, 'cwd').mockReturnValue(upath.resolve('/here'))
    const absolute = isWindows() ? '{C,D}:/c/' : '/c/'
    const { given, settings } = recipeOf('--include', 'a/*', '../b', absolute)
    const typed = [upath.resolve('/here/a/*'), upath.resolve('/b'), absolute]
    expect(settings.include).toEqual([getHomeDirectory(), ...typed])
    // what a build anew is given: its own default adds the home directory
    expect(given).toEqual(['--include', ...typed])
  })

  it('should say the version of now, or the index would be outdated as soon as it is built', () => {
    expect(recipeOf().version).toBe(INDEX_VERSION)
  })

  it('should keep the brackets of the directory it is relative to out of the glob', () => {
    vi.spyOn(process, 'cwd').mockReturnValue(upath.resolve('/data [1]'))
    expect(recipeOf('--include', 'a').given).toEqual(['--include', upath.resolve('/data [[]1[]]/a')])
  })

  it('should make each alternative of a relative include absolute, a `|` of the cwd being the character', () => {
    vi.spyOn(process, 'cwd').mockReturnValue(upath.resolve('/a|b'))
    const expected = ['c', 'd'].map((name) => {
      return upath.resolve(`/a[|]b/${name}`)
    })
    expect(recipeOf('--include', 'c|d').given).toEqual(['--include', ...expected])
  })
})
