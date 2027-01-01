import type { IndexRecipe } from '../../src/indexStore/IndexRecipe'
import { indexDefaultsOf } from '../../src/indexStore/indexDefaultsOf'
import { testIndexOptions } from './testIndexOptions'
import { testSettings } from './testSettings'

/** The recipe of an index of a test that is up to date by the defaults of bfind, case ignored. */
export function testRecipe(settings: Partial<IndexRecipe['settings']> = {}, given: string[] = []): IndexRecipe {
  return {
    settings: testSettings(settings),
    defaults: indexDefaultsOf(testIndexOptions(), { caseInsensitive: true }),
    given,
  }
}
