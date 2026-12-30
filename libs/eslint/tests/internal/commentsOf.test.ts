import type { Comment } from '../../src/internal/Comment'
import { Linter } from 'eslint'
import type { TSESLint } from '@typescript-eslint/utils'
import { commentsOf } from '../../src/internal/commentsOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import tsParser from '@typescript-eslint/parser'
import vueParser from 'vue-eslint-parser'

const read = (code: string, parser: Linter.Parser = tsParser as Linter.Parser) => {
  const linter = new Linter()
  linter.verify(code, { files: ['**/*.ts'], languageOptions: { parser } }, 'file.ts')
  const sourceCode = linter.getSourceCode() as unknown as TSESLint.SourceCode
  return { sourceCode, comments: commentsOf(sourceCode) }
}
const lines = (...text: string[]) => {
  return text.join('\n')
}
// The text of what each comment is on, or none
const onOf = (...text: string[]) => {
  const { sourceCode, comments } = read(lines(...text))
  return comments.map(({ on }) => {
    return on && sourceCode.getText(on)
  })
}

describe(commentsOf.name, () => {
  it('should give the kind, the place, the lines and the text without its marks of each comment', () => {
    const { comments } = read(
      lines('// One', 'run() // Two', '/* Three */ run()', '/**', ' * Four', ' *   deeper', ' */', '/*** Five */')
    )
    expect(
      comments.map(({ kind, place, lines: at, content }) => {
        return { kind, place, at, content }
      })
    ).toEqual([
      { kind: 'line', place: 'own-line', at: [1, 1], content: ['One'] },
      { kind: 'line', place: 'trailing', at: [2, 2], content: ['Two'] },
      { kind: 'block', place: 'inside', at: [3, 3], content: ['Three'] },
      { kind: 'tsdoc', place: 'own-line', at: [4, 7], content: ['', 'Four', '  deeper', ''] },
      { kind: 'block', place: 'own-line', at: [8, 8], content: ['** Five'] },
    ])
    expect(comments[1]?.range).toEqual([13, 19])
  })

  it('should give the text of a file with Windows line ends without them', () => {
    expect(read('/**\r\n * One\r\n */').comments[0]?.content).toEqual(['', 'One', ''])
  })

  it('should join line comments that follow each other alone on their lines, and no others', () => {
    const { comments } = read(
      lines('run() // One', '// Two', '// Three', '', '// Four', '/* Five */', '// Six', 'run() // Seven')
    )
    expect(
      comments.map(({ content, lines: at }) => {
        return [content, at]
      })
    ).toEqual([
      [['One'], [1, 1]],
      [
        ['Two', 'Three'],
        [2, 3],
      ],
      [['Four'], [5, 5]],
      [['Five'], [6, 6]],
      [['Six'], [7, 7]],
      [['Seven'], [8, 8]],
    ])
  })

  it('should keep a directive apart from the line comments around it, with its rules and its reason', () => {
    const { comments } = read(
      lines(
        '// One',
        '// eslint-disable-next-line a, b/c -- why -- so',
        '// Two',
        '// @ts-expect-error: why',
        'run()'
      )
    )
    expect(
      comments.map(({ directive }) => {
        return directive
      })
    ).toEqual([
      undefined,
      { name: 'eslint-disable-next-line', rules: ['a', 'b/c'], reason: 'why -- so' },
      undefined,
      { name: '@ts-expect-error', rules: [], reason: 'why' },
    ])
  })

  it.each([
    ['/* eslint-disable */', 'eslint-disable'],
    ['/* eslint no-console: off */', 'eslint'],
    ['/* global a */', 'global'],
    ['// @ts-nocheck', '@ts-nocheck'],
    ['/** @ts-ignore */', '@ts-ignore'],
    ['/// <reference types="node" />', 'reference'],
    ['// @reads src/x.ts', '@reads'],
    ['// eslint-disable', undefined],
    ['// eslint-disables nothing', undefined],
    ['/** eslint-disable */', undefined],
    ['// See @ts-ignore', undefined],
  ])('should read of %s the directive %s', (code, name) => {
    expect(read(code).comments[0]?.directive?.name).toBe(name)
  })

  it('should leave out the first line that names the program of a script', () => {
    expect(
      read(lines('#!/usr/bin/env node', '// One')).comments.map(({ content }) => {
        return content
      })
    ).toEqual([['One']])
  })

  it('should say what a comment is on: what starts on the next line', () => {
    expect(onOf('// One', 'export const a = 1')).toEqual(['export const a = 1'])
    expect(onOf('const a = {', '  // One', '  b: 1,', '}')).toEqual(['b: 1'])
    expect(onOf('type U =', '  // One', "  | 'a' | 'b'")).toEqual(["| 'a' | 'b'"])
    expect(onOf("type U = 'a'", '  // One', "  | 'b'")).toEqual(["'b'"])
    expect(onOf('/** One */', '// @ts-expect-error', 'run()')).toEqual(['run()', 'run()'])
    expect(onOf('// One', '@dec()', 'export class A {}')).toEqual(['export class A {}'])
    expect(onOf('// One', 'export @dec() class A {}')).toEqual(['export @dec() class A {}'])
    expect(onOf('class A {', '  // One', '  @dec() a = 1', '}')).toEqual(['@dec() a = 1'])
  })

  it('should say what a trailing comment is on: what ends on its line', () => {
    expect(onOf('run(); // One')).toEqual(['run();'])
    expect(onOf('const a = {', '  b: 1, // One', '}')).toEqual(['b: 1'])
    expect(onOf('const a = { // One', '}')).toEqual([undefined])
  })

  it('should put a comment on nothing before a blank line, before a block comment, in an empty block and at the end', () => {
    expect(onOf('// One', '', 'run()')).toEqual([undefined])
    expect(onOf('/* One */', '/* Two */', 'run()')).toEqual([undefined, 'run()'])
    expect(onOf('{', '  // One', '}')).toEqual([undefined])
    expect(onOf('run()', '// One')).toEqual([undefined])
  })

  it('should say the innermost node around a comment, and the program when there is none', () => {
    const { comments } = read(lines('// One', 'function f() {', '  // Two', '}', '// Three'))
    expect(
      comments.map(({ within }) => {
        return within.type
      })
    ).toEqual(['Program', 'BlockStatement', 'Program'])
  })

  it('should give the program for a comment outside its range, which starts at the first code for some parsers', () => {
    const startingAtCode = {
      parseForESLint: (code: string, options: Parameters<typeof tsParser.parseForESLint>[1]) => {
        const parsed = tsParser.parseForESLint(code, options)
        parsed.ast.range = [parsed.ast.body[0]!.range[0], code.length]
        return parsed
      },
    }
    const { comments } = read(lines('// One', 'run()'), startingAtCode as unknown as Linter.Parser)
    expect(comments[0]?.within.type).toBe('Program')
  })

  it('should give only the comments of the scripts of a component', () => {
    const code = lines(
      '<!-- One -->',
      '<template><!-- Two --></template>',
      '<script>',
      '// Three',
      'run()',
      '</script>'
    )
    expect(
      read(code, vueParser as Linter.Parser).comments.map(({ content, on }) => {
        return [content, on?.type]
      })
    ).toEqual([[['Three'], 'ExpressionStatement']])
  })

  it('should read a file once', () => {
    const { sourceCode, comments } = read('// One')
    expect(commentsOf(sourceCode)).toBe(comments)
  })

  it('should give comments of the type the rules share', () => {
    expectTypeOf(commentsOf).returns.toEqualTypeOf<readonly Comment[]>()
    expectTypeOf<Comment['kind']>().toEqualTypeOf<'line' | 'block' | 'tsdoc'>()
    expectTypeOf<Comment['place']>().toEqualTypeOf<'own-line' | 'trailing' | 'inside'>()
  })
})
