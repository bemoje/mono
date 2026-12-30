import { bemojePlugin } from '../src/bemojePlugin'
import { bemojeRecommended } from '../src/bemojeRecommended'
import { describe } from 'vitest'
import { enforceSplitImports } from '../src/enforceSplitImports'
import { expect } from 'vitest'
import { it } from 'vitest'
import { Linter } from 'eslint'

const lint = (code: string, ...entries: Linter.Config[]) => {
  return new Linter().verify(code, entries, 'file.js').map((message) => {
    return [message.ruleId, message.severity]
  })
}

describe('bemojeRecommended', () => {
  it('registers bemojePlugin as bemoje, with three rules and no other', () => {
    expect(bemojeRecommended.name).toBe('@bemoje/eslint/recommended')
    expect(bemojeRecommended.plugins?.bemoje).toBe(bemojePlugin)
    expect(bemojeRecommended.rules).toEqual({
      'bemoje/no-blank-line-between-comment-and-declaration': 'error',
      'bemoje/no-self-imports': 'error',
      'bemoje/no-bare-rethrow': 'warn',
    })
  })

  it('reports no-bare-rethrow as a warning and a blank line after a comment as an error', () => {
    const code = `try { run() } catch (error) { throw error }\n/**\n * a\n */\n\nrun()\n`
    expect(lint(code, bemojeRecommended)).toEqual([
      ['bemoje/no-bare-rethrow', 1],
      ['bemoje/no-blank-line-between-comment-and-declaration', 2],
    ])
  })

  it('runs beside an enforce entry, which shares the plugin', () => {
    expect(lint(`import { a, b } from "mod";`, bemojeRecommended, enforceSplitImports)).toEqual([
      ['bemoje/split-imports', 2],
    ])
  })
})
