import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { tsDocExtractAllComments } from './tsDocExtractAllComments'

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
