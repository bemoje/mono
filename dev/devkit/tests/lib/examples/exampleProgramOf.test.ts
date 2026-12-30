import { describe } from 'vitest'
import { exampleProgramOf } from '../../../src/lib/examples/exampleProgramOf'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

const PRINTED = 'if (valueOfExample !== undefined) console.log(valueOfExample)'

describe(exampleProgramOf.name, () => {
  it('should import what the example shows by its package', () => {
    const text = "import fs from 'node:fs'\nimport { a } from '../src/a'\n\nconst b = a(fs)\n"
    expect(exampleProgramOf(text, '@fix/a/a')).toBe(
      "import fs from 'node:fs'\nimport { a } from '@fix/a/a'\n\nconst b = a(fs)\n"
    )
  })

  it('should print the value of the last expression, awaited too, unless it is undefined', () => {
    expect(exampleProgramOf('a()\nb();\n', '@fix/a/a')).toBe(`a()\nconst valueOfExample = b()\n${PRINTED}\n`)
    expect(exampleProgramOf("import { a } from '../src/a'\n\nawait a()\n", '@fix/a/a')).toBe(
      `import { a } from '@fix/a/a'\n\nconst valueOfExample = await a()\n${PRINTED}\n`
    )
  })

  it('should leave an example that ends with no expression as it is', () => {
    expect(exampleProgramOf('a()\nconst b = 1\n', '@fix/a/a')).toBe('a()\nconst b = 1\n')
    expect(exampleProgramOf('', '@fix/a/a')).toBe('')
  })

  it('should give text', () => {
    expectTypeOf(exampleProgramOf).toEqualTypeOf<(text: string, specifier: string) => string>()
  })
})
