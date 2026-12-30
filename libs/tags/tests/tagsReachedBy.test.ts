import { defineTags } from '../src/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { or } from '../src/or'
import { tagsReachedBy } from '../src/tagsReachedBy'

describe(tagsReachedBy.name, () => {
  const tags = defineTags({
    ts: '**/*.ts',
    code: { any: ['ts'], not: ['ignored'] },
    published: { all: ['code', 'ts'] },
    cycle: { any: ['cycle', 'ts'] },
    other: 'x',
    ignored: '**/dist/**',
  })

  it('should give the tags a query names and those they are made of, each once', () => {
    expect(tagsReachedBy(tags, 'code')).toEqual(['code', 'ts', 'ignored'])
    expect(tagsReachedBy(tags, '!published', or('other', 'ts'))).toEqual([
      'published',
      'code',
      'ts',
      'ignored',
      'other',
    ])
    expect(tagsReachedBy(tags, { and: ['other'] })).toEqual(['other'])
    expect(tagsReachedBy(tags, 'nowhere' as never)).toEqual([])
    // A tag in a cycle has no path: nothing it names decides it
    expect(tagsReachedBy(tags, 'cycle')).toEqual(['cycle'])
  })
})
