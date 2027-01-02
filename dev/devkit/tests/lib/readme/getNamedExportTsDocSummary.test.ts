import { describe } from 'vitest'
import { expect } from 'vitest'
import { getNamedExportTsDocSummary } from '../../../src/lib/readme/getNamedExportTsDocSummary'
import { it } from 'vitest'

describe(getNamedExportTsDocSummary.name, () => {
  it('should return the TSDoc summary for a named export', () => {
    const code = ['/**', ' * Does something useful.', ' */', 'export function doSomething() {}'].join('\n')
    const result = getNamedExportTsDocSummary('doSomething', code)
    expect(result).toBe('Does something useful.')
  })

  it('should handle multi-line TSDoc summaries', () => {
    const code = [
      '/**',
      ' * First line of the summary.',
      ' * Second line continues here.',
      ' */',
      'export function myFunc() {}',
    ].join('\n')
    const result = getNamedExportTsDocSummary('myFunc', code)
    expect(result).toBe('First line of the summary. Second line continues here.')
  })

  it('should stop at @tags', () => {
    const code = [
      '/**',
      ' * Summary text.',
      ' * @param x A number.',
      ' */',
      'export function calc(x: number) {}',
    ].join('\n')
    const result = getNamedExportTsDocSummary('calc', code)
    expect(result).toBe('Summary text.')
  })

  it('should take the first paragraph alone, which an empty line or a code block ends', () => {
    const code = (...text: string[]) => {
      return ['/**', ...text, ' */', 'export function calc() {}'].join('\n')
    }
    const example = [' * ```ts', ' * calc()', ' * ```']
    expect(getNamedExportTsDocSummary('calc', code(' * One', ' * line.', ' *', ' * Two.'))).toBe('One line.')
    expect(getNamedExportTsDocSummary('calc', code(' * One.', ...example, ' * Two.'))).toBe('One.')
    expect(getNamedExportTsDocSummary('calc', code(' *', ' * One.', ' *', ...example))).toBe('One.')
    expect(getNamedExportTsDocSummary('calc', code(...example))).toBe('')
  })

  it('should not take a name for the start of a longer one', () => {
    const code = ['/**', ' * Docs for fooBar.', ' */', 'export function fooBar() {}'].join('\n')
    expect(getNamedExportTsDocSummary('foo', code)).toBeUndefined()
    expect(getNamedExportTsDocSummary('fooBar', code)).toBe('Docs for fooBar.')
  })

  it('should find a name that a file re-exports, also renamed, and not one it only starts', () => {
    const doc = (line: string) => {
      return ['/**', ' * Docs.', ' */', line].join('\n')
    }
    expect(getNamedExportTsDocSummary('round', doc("export { round } from 'es-toolkit'"))).toBe('Docs.')
    expect(getNamedExportTsDocSummary('round', doc("export { a, roundUp as round } from 'x'"))).toBe('Docs.')
    expect(getNamedExportTsDocSummary('Type', doc("export type { Type } from './types'"))).toBe('Docs.')
    expect(getNamedExportTsDocSummary('round', doc("export { roundUp } from 'x'"))).toBeUndefined()
    expect(getNamedExportTsDocSummary('round', doc("export { myround } from 'x'"))).toBeUndefined()
  })
})
