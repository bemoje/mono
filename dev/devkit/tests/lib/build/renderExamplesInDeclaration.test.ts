import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { renderExamplesInDeclaration } from '../../../src/lib/build/renderExamplesInDeclaration'

const lines = (...text: string[]) => {
  return text.join('\n')
}
const render = (declaration: string, codes: Record<string, string> = {}) => {
  return renderExamplesInDeclaration(declaration, (name) => {
    return codes[name]
  })
}

describe(renderExamplesInDeclaration.name, () => {
  it('should put the code of its example in place of the link of each declaration', () => {
    const declaration = lines(
      '/**',
      ' * One.',
      ' *',
      ' * @returns Two.',
      ' * @see {@link example}',
      ' */',
      'declare function a(): 1;',
      '/**',
      ' * @see {@link example}',
      ' */',
      'type B = 1;',
      '/** Three. */',
      'declare const c: 1;',
      'export { a, type B, c };'
    )
    expect(render(declaration, { a: "import b from 'b'\n\na(b)", B: 'const b: B = 1' })).toEqual({
      text: lines(
        '/**',
        ' * One.',
        ' *',
        ' * @returns Two.',
        ' * @example',
        " * import b from 'b'",
        ' *',
        ' * a(b)',
        ' */',
        'declare function a(): 1;',
        '/**',
        ' * @example',
        ' * const b: B = 1',
        ' */',
        'type B = 1;',
        '/** Three. */',
        'declare const c: 1;',
        'export { a, type B, c };'
      ),
      problems: [],
    })
  })

  it('should give a declaration with no link as it is', () => {
    expect(render('declare const a: 1;')).toEqual({ text: 'declare const a: 1;', problems: [] })
  })

  it('should escape the end of a comment in the code', () => {
    const { text } = render('/** @see {@link example} */\ndeclare const a: 1;', { a: "a('**/*.ts')" })
    expect(text).toBe(String.raw`/** @example
 * a('**\/*.ts') */
declare const a: 1;`)
  })

  it('should find the example of a declaration that the bundler renamed', () => {
    const { text, problems } = render('/** @see {@link example} */\ndeclare const a$1: 1;', { a: 'a()' })
    expect(problems).toEqual([])
    expect(text).toContain('@example\n * a()')
  })

  it('should name each link with no example, and one on what is no export', () => {
    const link = '/** @see {@link example} */'
    const { problems } = render(lines(link, 'declare const a: 1;', link, 'declare const b: 1;'))
    expect(problems).toEqual([
      expect.stringContaining('The TSDoc of "b" links to an example, and there is no example file'),
      expect.stringContaining('The TSDoc of "a" links to an example, and there is no example file'),
    ])
    const onMember = lines('interface A {', `  ${link}`, '  a: 1;', '}')
    expect(render(onMember, { A: 'a()' }).problems).toEqual([expect.stringContaining('is not that of an export')])
  })

  it('should give the text and the problems', () => {
    expectTypeOf(renderExamplesInDeclaration).returns.toEqualTypeOf<{ text: string; problems: string[] }>()
  })
})
