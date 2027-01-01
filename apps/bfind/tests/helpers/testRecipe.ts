import type { IndexRecipe } from '../../src/indexStore/IndexRecipe'
import { INDEX_VERSION } from '../../src/indexStore/INDEX_VERSION'
import { indexDefaultsOf } from '../../src/indexStore/indexDefaultsOf'
import { testIndexCommand } from './testIndexCommand'
import { testSettings } from './testSettings'

/** The recipe of an index of a test that is up to date by the defaults of bfind. */
export function testRecipe(settings: Partial<IndexRecipe['settings']> = {}, given: string[] = []): IndexRecipe {
  return {
    version: INDEX_VERSION,
    settings: testSettings(settings),
    defaults: indexDefaultsOf(testIndexCommand()),
    given,
  }
}
