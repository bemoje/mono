import type { Tags } from '../src/types/Tags'
import { defineTags } from '../src/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { filesTagged } from '../src/filesTagged'
import { indexTags } from '../src/indexTags'
import { it } from 'vitest'
import { tagProblems } from '../src/tagProblems'

describe(tagProblems.name, () => {
  const loose = (definitions: Record<string, unknown>) => {
    return { definitions, names: Object.keys(definitions) } as Tags<string>
  }

  it('should find nothing wrong with good definitions', () => {
    expect(tagProblems(defineTags({ ts: '**/*.ts', code: { any: ['ts'], files: [], what: 'code' } }))).toEqual([])
  })

  it('should name a definition of the wrong form, and leave out what is wrong', () => {
    const tags = loose({
      number: 1,
      list: ['a', 2],
      names: { any: 'ts', all: [1], not: {} },
      what: { files: 'a', what: 2 },
      key: { files: 'a', some: ['b'] },
      empty: { what: 'nothing' },
      ts: '**/*.ts',
    })
    expect(
      tagProblems(tags).map(({ message }) => {
        return message
      })
    ).toEqual([
      'The tag number files has to be a glob or a list of globs, and is left out.',
      'The tag list files has to be a glob or a list of globs, and is left out.',
      'The tag names any has to be a list of names of tags, and is left out.',
      'The tag names all has to be a list of names of tags, and is left out.',
      'The tag names not has to be a list of names of tags, and is left out.',
      'The tag what what has to be a string, and is left out.',
      'The tag key some is no key of a tag, and is left out. A tag has files, any, all, not, what.',
      'The tag empty says none of files, any, all and not, so it has no path.',
    ])
    expect(filesTagged(indexTags(tags, ['a', 'x.ts']), 'number')).toEqual([])
    expect(filesTagged(indexTags(tags, ['a', 'x.ts']), 'key')).toEqual(['a'])
  })

  it('should name a tag of no definition, and a cycle, whose tags have no path', () => {
    const tags = loose({
      a: { any: ['b'] },
      b: { files: '**', all: ['c'] },
      c: { not: ['a'] },
      d: { any: ['nowhere'] },
      self: { files: '**', any: ['self'] },
    })
    expect(tagProblems(tags)).toEqual([
      { tag: 'd', message: 'The tag d names nowhere in any, which is no tag: it has no path.' },
      { tag: 'a', message: 'The tag a is made of itself, through a -> b -> c -> a: each tag of it has no path.' },
      {
        tag: 'self',
        message: 'The tag self is made of itself, through self -> self: each tag of it has no path.',
      },
    ])
    expect(filesTagged(indexTags(tags, ['x']), 'a')).toEqual([])
    expect(filesTagged(indexTags(tags, ['x']), 'self')).toEqual([])
  })
})
