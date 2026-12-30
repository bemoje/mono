import { Linter } from 'eslint'
import { describe } from 'vitest'
import { enforceNoBareRethrow } from '../src/enforceNoBareRethrow'
import { enforceNoBlankLineBetweenCommentAndDeclaration } from '../src/enforceNoBlankLineBetweenCommentAndDeclaration'
import { enforceNoIndexImports } from '../src/enforceNoIndexImports'
import { enforceNoSelfImports } from '../src/enforceNoSelfImports'
import { enforceSplitImports } from '../src/enforceSplitImports'
import { expect } from 'vitest'
import { it } from 'vitest'
import path from 'node:path'

/**
 * ESLint's own config type takes the entries as they are, with no cast: the type checker holds this line to it
 * (`yarn typecheck`), which is what a typed eslint.config.ts does with them.
 */
const asConfig = (...entries: Linter.Config[]) => {
  return entries
}

describe('the ready-made config entries', () => {
  it('enforceSplitImports alone turns the rule on, under the name bemoje/split-imports', () => {
    const messages = new Linter().verify(`import { a, b } from "mod";`, asConfig(enforceSplitImports), 'file.js')
    expect(
      messages.map((message) => {
        return message.ruleId
      })
    ).toEqual(['bemoje/split-imports'])
    expect(messages[0]?.severity).toBe(2)
  })

  it('enforceNoIndexImports alone turns its rule on, and its fix names the subpath', () => {
    // The file is in the repo root, where node_modules links this package as a workspace
    const code = `import { splitImports } from "@bemoje/eslint";`
    const messages = new Linter().verify(code, asConfig(enforceNoIndexImports), 'file.js')
    expect(
      messages.map((message) => {
        return message.ruleId
      })
    ).toEqual(['bemoje/no-index-imports'])
    expect(messages[0]?.severity).toBe(2)
    expect(new Linter().verifyAndFix(code, asConfig(enforceNoIndexImports), 'file.js').output).toBe(
      `import { splitImports } from "@bemoje/eslint/splitImports";`
    )
  })

  it('enforceNoSelfImports alone turns its rule on, and its fix names the file', () => {
    // The file is in this package
    const code = `import { splitImports } from "@bemoje/eslint";`
    const filename = path.join(import.meta.dirname, '..', 'src', 'file.js')
    const messages = new Linter().verify(code, asConfig(enforceNoSelfImports), filename)
    expect(
      messages.map((message) => {
        return message.ruleId
      })
    ).toEqual(['bemoje/no-self-imports'])
    expect(messages[0]?.severity).toBe(2)
    expect(new Linter().verifyAndFix(code, asConfig(enforceNoSelfImports), filename).output).toBe(
      `import { splitImports } from "./splitImports";`
    )
  })

  it('enforceNoBareRethrow alone turns its rule on, which says what to throw', () => {
    const code = `try {} catch (error) { throw error }`
    const messages = new Linter().verify(code, asConfig(enforceNoBareRethrow), 'file.js')
    expect(
      messages.map((message) => {
        return [message.ruleId, message.severity]
      })
    ).toEqual([['bemoje/no-bare-rethrow', 2]])
    expect(messages[0]?.message).toContain('new Error(String(error), { cause: error })')
  })

  it('enforceNoBlankLineBetweenCommentAndDeclaration alone turns its rule on', () => {
    const code = [`export const before = 0`, `/**`, ` * Blah`, ` */`, ``, `export const a = 1`].join('\n')
    const messages = new Linter().verify(code, asConfig(enforceNoBlankLineBetweenCommentAndDeclaration), 'file.js')
    expect(
      messages.map((message) => {
        return message.ruleId
      })
    ).toEqual(['bemoje/no-blank-line-between-comment-and-declaration'])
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
