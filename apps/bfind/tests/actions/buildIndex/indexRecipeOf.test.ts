import { Command } from '@bemoje/cli/Command'
import { addIndexOptions } from '../../../src/actions/buildIndex/addIndexOptions'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { indexRecipeOf } from '../../../src/actions/buildIndex/indexRecipeOf'
import { isWindows } from '@bemoje/os/isWindows'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

describe(indexRecipeOf.name, () => {
  const cmd = addIndexOptions(new Command('index'))
  const recipeOf = (...argv: string[]) => {
    return indexRecipeOf({ cmd, argv }, { caseInsensitive: true })
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should make a relative root directory absolute, and leave an absolute one as it is written', () => {
    vi.spyOn(process, 'cwd').mockReturnValue(upath.resolve('/here'))
    const absolute = isWindows() ? '{C,D}:/c/' : '/c/'
    const { given, settings } = recipeOf('--rootdirs', 'a/*', '../b', absolute)
    expect(settings.rootdirs).toEqual([upath.resolve('/here/a/*'), upath.resolve('/b'), absolute])
    expect(given).toEqual(['--rootdirs', ...settings.rootdirs])
  })

  it('should keep the brackets of the directory it is relative to out of the glob', () => {
    vi.spyOn(process, 'cwd').mockReturnValue(upath.resolve('/data [1]'))
    expect(recipeOf('--rootdirs', 'a').settings.rootdirs).toEqual([upath.resolve('/data [[]1[]]/a')])
  })
})
