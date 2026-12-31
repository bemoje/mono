import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { withExampleLink } from '../../../src/lib/examples/withExampleLink'

const LINK = { name: 'a', specifier: '../examples/a.example' } as const
const IMPORT = "import type * as example from '../examples/a.example'"
const TSDOC = '/**\n * @see {@link example}\n */'

const lines = (...text: string[]) => {
  return `${text.join('\n')}\n`
}
// The text with the link, without the import above it
const tagged = (...text: string[]) => {
  const linked = withExampleLink(lines(IMPORT, '', ...text), LINK)
  return linked.slice(lines(IMPORT, '').length)
}

describe(withExampleLink.name, () => {
  it('should add the import after the last one, and at the top of a file with none', () => {
    const code = [...TSDOC.split('\n'), 'export const a = 1']
    expect(withExampleLink(lines("import b from 'b'", "import c from 'c'", '', ...code), LINK)).toBe(
      lines("import b from 'b'", "import c from 'c'", IMPORT, '', ...code)
    )
    expect(withExampleLink(lines(...code), LINK)).toBe(lines(IMPORT, '', ...code))
  })

  it('should end the TSDoc of the export with the link, after its tags, and open one of a single line', () => {
    expect(tagged('/**', ' * One.', ' */', 'export const a = 1')).toBe(
      lines('/**', ' * One.', ' *', ' * @see {@link example}', ' */', 'export const a = 1')
    )
    expect(tagged('/**', ' * One.', ' *', ' * @returns Two.', ' */', 'export const a = 1')).toBe(
      lines('/**', ' * One.', ' *', ' * @returns Two.', ' * @see {@link example}', ' */', 'export const a = 1')
    )
    expect(tagged('/** Of the file. */', '', '/**', ' * One.', ' */', 'export const a = 1')).toBe(
      lines(
        '/** Of the file. */',
        '',
        '/**',
        ' * One.',
        ' *',
        ' * @see {@link example}',
        ' */',
        'export const a = 1'
      )
    )
    expect(tagged('/** One. */', 'export const a = 1')).toBe(
      lines('/**', ' * One.', ' *', ' * @see {@link example}', ' */', 'export const a = 1')
    )
  })

  it('should make a TSDoc of the link alone for an export with none, above a directive', () => {
    expect(tagged('export const a = 1')).toBe(lines(TSDOC, 'export const a = 1'))
    expect(tagged('const b = 1', '// @ts-expect-error', 'export const a = 1')).toBe(
      lines('const b = 1', TSDOC, '// @ts-expect-error', 'export const a = 1')
    )
  })

  it('should put the link on the first of the overloads, and on a value, a class and a type', () => {
    const overloads = ['export function a(b: 1): 1', 'export function a(b: any) {}']
    expect(tagged(...overloads)).toBe(lines(TSDOC, ...overloads))
    for (const declaration of ['const a = 1', 'export class a {}', 'export type a = 1', 'export interface a {}']) {
      expect(tagged('export const b = 1', declaration)).toBe(lines('export const b = 1', TSDOC, declaration))
    }
  })

  it('should add only what is missing, and change nothing where both are there', () => {
    const linked = lines(IMPORT, '', TSDOC, 'export const a = 1')
    expect(withExampleLink(linked, LINK)).toBe(linked)
    expect(withExampleLink(lines(IMPORT, '', 'export const a = 1'), LINK)).toBe(linked)
    expect(withExampleLink(lines(TSDOC, 'export const a = 1'), LINK)).toBe(linked)
  })

  it('should throw for a file that declares no such export, as one that exports it again from a package', () => {
    for (const code of ['export const b = 1', "export { a } from 'a'"]) {
      expect(() => {
        return withExampleLink(code, LINK)
      }).toThrow('declares no "a"')
    }
  })

  it('should take the name and the specifier', () => {
    expectTypeOf(withExampleLink).toEqualTypeOf<
      (text: string, link: { name: string; specifier: string }) => string
    >()
  })
})
