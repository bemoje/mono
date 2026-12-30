import { describe } from 'vitest'
import { expect } from 'vitest'
import { extensionsOf } from '../../../../src/actions/search/paths/extensionsOf'
import { it } from 'vitest'

describe(extensionsOf.name, () => {
  it('should leave out an extension with an odd number of !, and search one with an even number', () => {
    expect(extensionsOf({ ext: ['ts', '!json', '!!md', '!.css', '!'] })).toEqual({
      wanted: ['ts', 'md'],
      ignored: ['json', '.css', ''],
    })
    expect(extensionsOf({})).toEqual({ wanted: [], ignored: [] })
  })
})
