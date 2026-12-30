import { describe } from 'vitest'
import { expect } from 'vitest'
import { insertLibImports } from '../../../src/lib/scaffold/insertLibImports'
import { it } from 'vitest'
import type { LibImport } from '../../../src/repo/exports/LibImport'

const lib = (packageName: string, name: string, isType = false): LibImport => {
  return {
    name,
    packageName,
    statement: `import ${isType ? 'type ' : ''}{ ${name} } from '${packageName}/${name}'`,
  }
}
const mapAsync = lib('@bemoje/iter', 'mapAsync')
const map = lib('@bemoje/array', 'map')
const Foo = lib('@bemoje/types', 'Foo', true)
const candidates = [mapAsync, map, Foo]

const run = (source: string, from = candidates) => {
  return insertLibImports(source, 'a.ts', from)
}

describe(insertLibImports.name, () => {
  it('imports a used name, at the top of a file with no import', () => {
    const { source, inserted } = run('await mapAsync(a, f)\n')
    expect(source).toBe("import { mapAsync } from '@bemoje/iter/mapAsync'\n\nawait mapAsync(a, f)\n")
    expect(inserted).toEqual([mapAsync])
  })

  it('imports a type as the report prints it', () => {
    expect(run('let a: Foo\n').source).toContain("import type { Foo } from '@bemoje/types/Foo'")
  })

  it('does not import a name that stands after a dot, as a property key, in a string or in a comment', () => {
    const source = [
      'items.map(f)',
      'const o = { map: 1 }',
      'interface A { map(): void }',
      "const s = 'mapAsync'",
      '// mapAsync',
      'class C { map() {} }',
      '',
    ].join('\n')
    expect(run(source)).toEqual({ source, inserted: [] })
  })

  it('imports a name used as a shorthand property or an argument', () => {
    expect(run('const o = { mapAsync }\nf(map)\n').inserted).toEqual([map, mapAsync])
  })

  it('does not import a name the file already imports or declares', () => {
    const source = "import { map } from 'x'\nfunction mapAsync() {}\nmapAsync(map)\n"
    expect(run(source)).toEqual({ source, inserted: [] })
  })

  it('leaves out the candidates it is not given, as those of the own workspace', () => {
    const source = 'mapAsync()\n'
    expect(run(source, [map])).toEqual({ source, inserted: [] })
  })

  it('changes nothing when nothing is missing', () => {
    const source = "import { x } from 'x'\n\nx()\n"
    expect(run(source)).toEqual({ source, inserted: [] })
  })

  it('puts the statements in order after the last import, and keeps the line breaks of the file', () => {
    const source = "import a from 'a' // note\r\nimport b from 'b'\r\n\r\nmap(mapAsync)\r\n"
    expect(run(source).source).toBe(
      "import a from 'a' // note\r\nimport b from 'b'\r\n" +
        "import { map } from '@bemoje/array/map'\r\nimport { mapAsync } from '@bemoje/iter/mapAsync'\r\n" +
        '\r\nmap(mapAsync)\r\n'
    )
  })

  it('keeps a shebang first', () => {
    expect(run('#!/usr/bin/env node\nmap()\n').source.startsWith('#!/usr/bin/env node\nimport { map }')).toBe(true)
  })
})
