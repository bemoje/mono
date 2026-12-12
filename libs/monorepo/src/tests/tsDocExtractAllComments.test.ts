import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { tsDocExtractAllComments } from '../tsDocExtractAllComments'

describe(tsDocExtractAllComments.name, () => {
  it('should extract a single TSDoc block comment', () => {
    const code = ['/**', ' * A summary line.', ' */', 'export function foo() {}'].join('\n')
    const results = [...tsDocExtractAllComments(code)]
    expect(results).toHaveLength(1)
    expect(results[0].start).toBe(0)
    expect(results[0].end).toBe(2)
    expect(results[0].match).toBe('/**\n * A summary line.\n */')
    expect(results[0].nextLine).toBe('export function foo() {}')
  })

  it('should extract multiple TSDoc block comments', () => {
    const code = [
      '/**',
      ' * First.',
      ' */',
      'export function a() {}',
      '',
      '/**',
      ' * Second.',
      ' */',
      'export function b() {}',
    ].join('\n')
    const results = [...tsDocExtractAllComments(code)]
    expect(results).toHaveLength(2)
    expect(results[0].match).toContain('First.')
    expect(results[1].match).toContain('Second.')
  })

  it('should skip empty lines when determining nextLine', () => {
    const code = ['/**', ' * Comment.', ' */', '', 'export function foo() {}'].join('\n')
    const results = [...tsDocExtractAllComments(code)]
    expect(results).toHaveLength(1)
    expect(results[0].nextLine).toBe('export function foo() {}')
  })

  it('should return no results for code without TSDoc', () => {
    const code = 'const x = 1;\nconst y = 2;'
    const results = [...tsDocExtractAllComments(code)]
    expect(results).toHaveLength(0)
  })

  it('should handle TSDoc at end of file with trailing empty line', () => {
    const code = ['/**', ' * Last comment.', ' */', ''].join('\n')
    const results = [...tsDocExtractAllComments(code)]
    expect(results).toHaveLength(1)
    expect(results[0].nextLine).toBe('')
  })

  it('should handle TSDoc at end of file with no trailing content', () => {
    const code = ['/**', ' * Last comment.', ' */'].join('\n')
    const results = [...tsDocExtractAllComments(code)]
    expect(results).toHaveLength(1)
    expect(results[0].nextLine).toBeUndefined()
  })

  it('should extract a one-line comment, and give its line as start and end', () => {
    const code = ['const a = 1', '/** A summary. */', 'export function foo() {}'].join('\n')
    expect([...tsDocExtractAllComments(code)]).toEqual([
      { start: 1, end: 1, match: '/** A summary. */', nextLine: 'export function foo() {}' },
    ])
  })

  it('should extract comments of one line and of more lines in the order they are in', () => {
    const code = [
      '/** One. */',
      'export const a = 1',
      '/**',
      ' * Two.',
      ' */',
      'export const b = 2',
      '  /** Three. */',
    ].join('\n')
    expect(
      [...tsDocExtractAllComments(code)].map(({ start, end }) => {
        return [start, end]
      })
    ).toEqual([
      [0, 0],
      [2, 4],
      [6, 6],
    ])
  })

  it('should not take /**/ or a comment that is not TSDoc for one', () => {
    const code = ['/**/', '/* Not TSDoc. */', '/*', ' * Not TSDoc.', ' */', 'export const a = 1'].join('\n')
    expect([...tsDocExtractAllComments(code)]).toHaveLength(0)
  })

  it('should not end a TSDoc comment at the end of a comment before it', () => {
    const code = ['/*', ' * Not TSDoc.', ' */', '/**', ' * TSDoc.', ' */', 'export const a = 1'].join('\n')
    const results = [...tsDocExtractAllComments(code)]
    expect(results).toHaveLength(1)
    expect(results[0].match).toBe('/**\n * TSDoc.\n */')
  })

  it('should find no comment that does not end', () => {
    const code = ['/**', ' * Never ends.', 'export const a = 1'].join('\n')
    expect([...tsDocExtractAllComments(code)]).toHaveLength(0)
  })

  it('should track offsets correctly for multiple comments', () => {
    const code = [
      '/**',
      ' * First.',
      ' */',
      'export function a() {}',
      '/**',
      ' * Second.',
      ' */',
      'export function b() {}',
    ].join('\n')
    const results = [...tsDocExtractAllComments(code)]
    expect(results[0].start).toBe(0)
    expect(results[0].end).toBe(2)
    expect(results[1].start).toBe(4)
    expect(results[1].end).toBe(6)
  })
})
