import type { TSESTree } from '@typescript-eslint/utils'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isExported } from '../../src/internal/isExported'
import { it } from 'vitest'
import { simpleTraverse } from '@typescript-eslint/typescript-estree'
import { parse } from '@typescript-eslint/typescript-estree'

describe(isExported.name, () => {
  it('should be false for a statement that is not one of the module itself', () => {
    const program = parse('if (a) var b = 1\nexport { b }')
    simpleTraverse(program, { enter: () => {} }, true)
    const { consequent } = program.body[0] as TSESTree.IfStatement
    expect(isExported(consequent)).toBe(false)
  })

  it('should take a statement', () => {
    expectTypeOf(isExported).toEqualTypeOf<(statement: TSESTree.Node) => boolean>()
  })
})
