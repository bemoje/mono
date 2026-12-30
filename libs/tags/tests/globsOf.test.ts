import assert from 'node:assert'
import { defineTags } from '../src/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { globsOf } from '../src/globsOf'
import { it } from 'vitest'
import { or } from '../src/or'

describe(globsOf.name, () => {
  const tags = defineTags({
    ts: '**/*.ts',
    js: '**/*.js',
    code: { any: ['ts', 'js'] },
    changeset: ['.changeset/*.md', '!.changeset/README.md'],
    docs: '**/*.md',
    ignored: ['**/node_modules/**', '**/*.temp.*'],
    back: ['a/**', '!a/b/**', 'a/b/c'],
    root: { not: ['code'] },
    both: { all: ['ts', 'docs'] },
    withDocs: { any: ['changeset', 'docs'] },
    temp: '**/*.temp.*',
    docsNotChanges: { files: '**/*.md', not: ['temp'] },
    notChanges: { files: '**/*.md', not: ['changeset'] },
    nothing: { what: 'nothing' },
  })

  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(globsOf(tags, 'code', '!ignored'), {
        ok: true,
        include: ['**/*.ts', '**/*.js'],
        exclude: ['**/node_modules/**', '**/*.temp.*'],
      })
      assert.deepStrictEqual(globsOf(tags, 'ts', 'docs'), {
        ok: false,
        reason: '"ts" and "docs" both have to match, which globs do not say.',
      })
    }).not.toThrow()
  })

  it('should give a tag its globs as written: its ! globs and the tags of its not as excludes', () => {
    expect(globsOf(tags, 'changeset')).toEqual({
      ok: true,
      include: ['.changeset/*.md'],
      exclude: ['.changeset/README.md'],
    })
    expect(globsOf(tags, 'root')).toEqual({ ok: true, include: ['**'], exclude: ['**/*.ts', '**/*.js'] })
    expect(globsOf(tags, 'docsNotChanges')).toEqual({ ok: true, include: ['**/*.md'], exclude: ['**/*.temp.*'] })
    expect(globsOf(tags, or('ts', 'docs'), '!ignored')).toEqual({
      ok: true,
      include: ['**/*.ts', '**/*.md'],
      exclude: ['**/node_modules/**', '**/*.temp.*'],
    })
    // One part of an or that leaves out, beside parts that take nothing
    expect(globsOf(tags, or('changeset', 'nothing'))).toEqual({
      ok: true,
      include: ['.changeset/*.md'],
      exclude: ['.changeset/README.md'],
    })
  })

  it('should take every path for no positive argument, and nothing for a name of no tag', () => {
    expect(globsOf(tags)).toEqual({ ok: true, include: ['**'], exclude: [] })
    expect(globsOf(tags, '!ts')).toEqual({ ok: true, include: ['**'], exclude: ['**/*.ts'] })
    expect(globsOf(tags, 'nowhere' as never, '!ts')).toEqual({ ok: true, include: [], exclude: [] })
  })

  it('should say why there are no globs', () => {
    const reason = (...query: Parameters<typeof globsOf<string>>[1][]) => {
      const globs = globsOf(tags, ...(query as never[]))
      return globs.ok ? undefined : globs.reason
    }
    expect(reason('both')).toBe('both has all, which globs do not say.')
    expect(reason('back')).toBe(
      'back takes a path back after a ! glob, which a list to take and a list to leave out do not say.'
    )
    expect(reason('withDocs')).toBe(
      'withDocs: one part leaves out with a ! glob what another may take, which globs do not say.'
    )
    expect(reason('notChanges')).toBe(
      'notChanges: not changeset: changeset has a ! glob, so leaving it out would take paths back.'
    )
    expect(reason({ and: ['ts'] })).toBe('and is the files of two tags at once, which globs do not say.')
    expect(reason({ or: ['!ts'] })).toBe('!ts is a ! only at the top of a query.')
    expect(reason('ts', '!both')).toBe('both has all, which globs do not say.')
    expect(reason('ts', '!changeset')).toBe(
      'the query leaves out changeset: changeset has a ! glob, so leaving it out would take paths back.'
    )
  })
})
