import type { FileImport } from '../types/FileImport'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getFileImports } from '../getFileImports'
import { it } from 'vitest'
import upath from 'upath'

describe(getFileImports.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  /** Writes the code to a file of the fixture and reads its imports. */
  const importsOf = (code: string, filename = 'tricky.ts'): FileImport[] => {
    const filepath = upath.join(fixture.root, 'libs/a/src', filename)
    fs.outputFileSync(filepath, code)
    return getFileImports(filepath)
  }

  it('should read every import statement of the file', () => {
    const filepath = upath.join(fixture.root, 'libs/a/src/one.ts')
    const imports = getFileImports(filepath)
    expect(
      imports.map((imp) => {
        return imp.filepath
      })
    ).toEqual([filepath, filepath, filepath])
    expect(
      imports.map((imp) => {
        return imp.specifier
      })
    ).toEqual(['node:fs', 'ext-one', './two'])
    expect(
      imports.map((imp) => {
        return imp.specifierType
      })
    ).toEqual(['builtin', 'package', 'relative'])
    expect(
      imports.map((imp) => {
        return imp.kind
      })
    ).toEqual(['import', 'import', 'import'])
    expect(imports[0].defaultName).toBe('fs')
    expect(imports[1].named).toEqual([{ name: 'ext', propertyName: undefined, isTypeOnly: false }])
  })

  it('should tell type imports apart', () => {
    const [first, , third] = getFileImports(upath.join(fixture.root, 'libs/a/src/two.ts'))
    expect(first.isTypeOnly).toBe(true)
    expect(first.named).toEqual([{ name: 'B', propertyName: undefined, isTypeOnly: true }])
    expect(third.isTypeOnly).toBe(false)
  })

  it('should give an indented import, two imports on one line, and the text and place of each', () => {
    const code = "if (true) {}\n  import { a } from './a'\nimport b from 'b'; import * as c from 'node:path'\n"
    const imports = importsOf(code)
    expect(
      imports.map(({ code }) => {
        return code
      })
    ).toEqual(["import { a } from './a'", "import b from 'b';", "import * as c from 'node:path'"])
    for (const imp of imports) {
      expect(code.slice(imp.start, imp.end)).toBe(imp.code)
      expect(code.slice(imp.specifierStart, imp.specifierEnd)).toBe(imp.specifier)
    }
    expect(imports[1].defaultName).toBe('b')
    expect(imports[2]).toMatchObject({ namespaceName: 'c', defaultName: undefined, named: [] })
  })

  it('should read an import with attributes, and one with a comment inside, as they are written', () => {
    const multi = "import {\n  // the one\n  one,\n  /* and the other */ two as other,\n} from './one'"
    const [json, withComment] = importsOf(`import data from './data.json' with { type: 'json' }\n${multi}\n`)
    expect(json).toMatchObject({
      specifier: './data.json',
      defaultName: 'data',
      code: "import data from './data.json' with { type: 'json' }",
    })
    expect(withComment.code).toBe(multi)
    expect(withComment.named).toEqual([
      { name: 'one', propertyName: undefined, isTypeOnly: false },
      { name: 'other', propertyName: 'two', isTypeOnly: false },
    ])
  })

  it('should give the type keyword of each name, a default with names, and a side effect import', () => {
    const [mixed, sideEffect, deferred] = importsOf(
      "import x, { type A, b } from 'pkg'\nimport './side'\nimport defer * as lazy from './lazy'\n"
    )
    expect(mixed).toMatchObject({
      isTypeOnly: false,
      defaultName: 'x',
      named: [
        { name: 'A', propertyName: undefined, isTypeOnly: true },
        { name: 'b', propertyName: undefined, isTypeOnly: false },
      ],
    })
    expect(sideEffect).toMatchObject({
      kind: 'import',
      defaultName: undefined,
      namespaceName: undefined,
      named: [],
    })
    expect(deferred).toMatchObject({ isTypeOnly: false, namespaceName: 'lazy' })
  })

  it('should leave out what only looks like an import: in a comment, in a string', () => {
    const code = [
      "// import { a } from './commented'",
      "/*\nimport { b } from './blockComment'\n*/",
      "const text = `\nimport { c } from './inString'\n`",
      'const other = "import d from \'./inQuotes\'"',
      '',
    ].join('\n')
    expect(importsOf(code)).toEqual([])
  })

  it('should give export from, with the names as they are exported, and star exports', () => {
    const [named, typed, star, starAs] = importsOf(
      [
        "export { a, b as c } from './ab'",
        "export type { T } from './types'",
        "export * from './all'",
        "export * as ns from './ns'",
        'export { local }',
        'const local = 1',
        '',
      ].join('\n')
    )
    expect(named).toMatchObject({
      kind: 'export',
      isTypeOnly: false,
      named: [
        { name: 'a', propertyName: undefined, isTypeOnly: false },
        { name: 'c', propertyName: 'b', isTypeOnly: false },
      ],
    })
    expect(typed).toMatchObject({ isTypeOnly: true, named: [{ name: 'T', isTypeOnly: true }] })
    expect(star).toMatchObject({ kind: 'export', specifier: './all', namespaceName: undefined, named: [] })
    expect(starAs).toMatchObject({ namespaceName: 'ns' })
  })

  it('should give import() and require() of a string, wherever they are, and not those of an expression', () => {
    const code = [
      "import fs = require('fs')",
      "import type Types = require('./types')",
      'async function load(name: string) {',
      "  const a = await import('./lazy')",
      '  const b = await import(`./template`)',
      "  const c = require('./required')",
      '  const d = await import(name)',
      "  const e = module.require('./notTheGlobal')",
      '  return [a, b, c, d, e]',
      '}',
      'export const loaded = load',
      '',
    ].join('\n')
    const imports = importsOf(code)
    expect(
      imports.map(({ kind, specifier }) => {
        return [kind, specifier]
      })
    ).toEqual([
      ['require', 'fs'],
      ['require', './types'],
      ['dynamic', './lazy'],
      ['dynamic', './template'],
      ['require', './required'],
    ])
    expect(imports[0]).toMatchObject({ namespaceName: 'fs', isTypeOnly: false })
    expect(imports[1]).toMatchObject({ namespaceName: 'Types', isTypeOnly: true })
    expect(imports[2]).toMatchObject({ code: "import('./lazy')", namespaceName: undefined, named: [] })
    for (const imp of imports) {
      expect(code.slice(imp.specifierStart, imp.specifierEnd)).toBe(imp.specifier)
    }
  })

  it('should leave out a module that is not a string, as code that does not compile can have it', () => {
    const code = [
      'import a from notAString',
      'export { b } from notAString',
      'import c = require(notAString)',
      'import d = Namespace.Member',
      "const e = require('./one', 'two')",
      "const f = load('./other')",
      '',
    ].join('\n')
    expect(importsOf(code)).toEqual([])
  })

  it('should tell a path from a root apart from a package and a relative path, also in a .tsx file', () => {
    const [unix, windows, scoped, parent] = importsOf(
      [
        "import a from '/abs/a'",
        "import b from 'C:/abs/b'",
        "import c from '@scope/pkg'",
        "import d from '..'",
        'export const el = <div>{[a, b, c, d]}</div>',
        '',
      ].join('\n'),
      'view.tsx'
    )
    expect(
      [unix, windows, scoped, parent].map((imp) => {
        return imp.specifierType
      })
    ).toEqual(['absolute', 'absolute', 'package', 'relative'])
  })

  it('should give the re-exports of an index file, and nothing for a file without imports', () => {
    expect(getFileImports(upath.join(fixture.root, 'libs/b/src/index.ts'))).toMatchObject([
      { kind: 'export', specifier: './bee' },
    ])
    expect(importsOf('export const nothing = 1\n')).toEqual([])
  })
})
