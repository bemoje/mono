import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { declarationsReachedFrom } from '../../src/internal/declarationsReachedFrom'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { parseForESLint } from '@typescript-eslint/parser'

const parsed = (code: string) => {
  const { ast, visitorKeys } = parseForESLint(code, { range: true })
  return { ast, visitorKeys } as unknown as TSESLint.SourceCode
}

describe(declarationsReachedFrom.name, () => {
  const code = parsed('type A = B\ntype B = { b: 1 }\ntype C = 1')
  const [a, b] = code.ast.body

  it('should give what a declaration names, and not itself or another', () => {
    expect([...declarationsReachedFrom([a!], code)]).toEqual([b])
  })

  it('should reach nothing through a node whose keys the parser does not give', () => {
    const withoutKeys = { ast: code.ast, visitorKeys: {} } as TSESLint.SourceCode
    expect(declarationsReachedFrom([a!], withoutKeys).size).toBe(0)
  })

  it('should give nodes', () => {
    expectTypeOf(declarationsReachedFrom).returns.toEqualTypeOf<Set<TSESTree.Node>>()
  })
})
