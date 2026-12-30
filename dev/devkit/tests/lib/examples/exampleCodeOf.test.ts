import { describe } from 'vitest'
import { exampleCodeOf } from '../../../src/lib/examples/exampleCodeOf'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(exampleCodeOf.name, () => {
  it('should leave out the import of what it shows, and keep every other import and the blank lines', () => {
    const text = [
      "import fs from 'node:fs'",
      "import { a } from '../src/a'",
      "import { b } from '@fix/b'",
      '',
      'a(fs)',
      '',
      'b()',
      '',
    ].join('\n')
    expect(exampleCodeOf(text)).toBe("import fs from 'node:fs'\nimport { b } from '@fix/b'\n\na(fs)\n\nb()")
  })

  it('should give the code of an example that imports nothing by a relative path as it is', () => {
    expect(exampleCodeOf("import { b } from '@fix/b'\n\nb()\n")).toBe("import { b } from '@fix/b'\n\nb()")
  })

  it('should throw for a word that starts with an at sign, and let one in a package name stand', () => {
    expect(() => {
      return exampleCodeOf("import { a } from '../src/a'\n\n@a()\nclass B {}\n")
    }).toThrow('"@a()" would end the example')
    expect(() => {
      return exampleCodeOf('class B { @a() b = 1 }')
    }).toThrow('"@a()"')
    expect(exampleCodeOf("a('me@fix.com')")).toBe("a('me@fix.com')")
  })

  it('should give text', () => {
    expectTypeOf(exampleCodeOf).toEqualTypeOf<(text: string) => string>()
  })
})
