import { Linter } from 'eslint'
import { describe } from 'vitest'
import { enforceNoBlankLineBetweenCommentAndDeclaration } from './enforceNoBlankLineBetweenCommentAndDeclaration'
import { enforceSplitImports } from './enforceSplitImports'
import { expect } from 'vitest'
import { it } from 'vitest'

/**
 * ESLint's own config type takes the entries as they are, with no cast: the type checker holds this line to it
 * (`yarn typecheck`), which is what a typed eslint.config.ts does with them.
 */
const asConfig = (...entries: Linter.Config[]) => entries

describe('the ready-made config entries', () => {
  it('enforceSplitImports alone turns the rule on, under the name bemoje/split-imports', () => {
    const messages = new Linter().verify(`import { a, b } from "mod";`, asConfig(enforceSplitImports), 'file.js')
    expect(messages.map((message) => message.ruleId)).toEqual(['bemoje/split-imports'])
    expect(messages[0]?.severity).toBe(2)
  })

  it('enforceNoBlankLineBetweenCommentAndDeclaration alone turns its rule on', () => {
    const code = [`export const before = 0`, `/**`, ` * Blah`, ` */`, ``, `export const a = 1`].join('\n')
    const messages = new Linter().verify(code, asConfig(enforceNoBlankLineBetweenCommentAndDeclaration), 'file.js')
    expect(messages.map((message) => message.ruleId)).toEqual([
      'bemoje/no-blank-line-between-comment-and-declaration',
    ])
  })

  it('both in one list work together, each fixing its own problem: they register the same plugin object', () => {
    const code = [`import { a, b } from "mod";`, `/**`, ` * Blah`, ` */`, ``, `export const c = a + b`].join('\n')
    const fixed = new Linter().verifyAndFix(
      code,
      asConfig(enforceSplitImports, enforceNoBlankLineBetweenCommentAndDeclaration),
      'file.js'
    )
    expect(fixed.messages).toEqual([])
    expect(fixed.output).toBe(
      [
        `import { a } from "mod";`,
        `import { b } from "mod";`,
        `/**`,
        ` * Blah`,
        ` */`,
        `export const c = a + b`,
      ].join('\n')
    )
  })

  it('a file with neither problem is clean', () => {
    const code = [`import { a } from "mod";`, `/**`, ` * Blah`, ` */`, `export const c = a`].join('\n')
    const messages = new Linter().verify(
      code,
      asConfig(enforceSplitImports, enforceNoBlankLineBetweenCommentAndDeclaration),
      'file.js'
    )
    expect(messages).toEqual([])
  })
})
