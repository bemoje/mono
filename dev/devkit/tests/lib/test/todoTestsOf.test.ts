import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { todoTestsOf } from '../../../src/lib/test/todoTestsOf'

describe(todoTestsOf.name, () => {
  it('should find it.todo, test.todo, describe.todo and it.concurrent.todo with their line and name', () => {
    const text = [
      "it.todo('a')",
      'test.todo(`b`)',
      "describe.todo('c')",
      '',
      "it.concurrent.todo('d')",
      'it.todo(name)',
      'it.todo()',
    ].join('\n')
    expect(todoTestsOf('x.test.ts', text)).toEqual([
      { filepath: 'x.test.ts', line: 1, name: 'a' },
      { filepath: 'x.test.ts', line: 2, name: 'b' },
      { filepath: 'x.test.ts', line: 3, name: 'c' },
      { filepath: 'x.test.ts', line: 5, name: 'd' },
      { filepath: 'x.test.ts', line: 6, name: 'name' },
      { filepath: 'x.test.ts', line: 7, name: '' },
    ])
  })

  it('should find none in a string, a template or a comment, of another object, or of it.skip', () => {
    const text = [
      'const a = "it.todo(\'x\')"',
      "const b = `it.todo('x')`",
      "// it.todo('x')",
      "/* test.todo('x') */",
      "other.todo('x')",
      "it.skip('x', () => {})",
      "it('x', () => {})",
    ].join('\n')
    expect(todoTestsOf('x.test.ts', text)).toEqual([])
  })
})
