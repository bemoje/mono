import type { LibsTsDocCheck } from '../types/LibsTsDocCheck'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { checkLibsTsDoc } from '../checkLibsTsDoc'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import upath from 'upath'

// libs/b of the fixture, with an export in a file of its own that is documented, two that share a file, and two that
// share a file with the ignore comment
const FILES: Record<string, string> = {
  'src/index.ts': [
    "export * from './documented'",
    "export * from './several'",
    "export * from './ignored'",
    "export * from './undocumented'",
    "export * from './reexported'",
    '',
  ].join('\n'),
  'src/documented.ts': '/**\n * Is documented, with `@types/` in it.\n */\nexport function documented() {}\n',
  'src/several.ts': 'export const alpha = 1\nexport const beta = 2\nexport type OnlyAType = string\n',
  'src/ignored.ts': '// @ignore missing-tsdoc-files\nexport const gamma = 1\nexport const delta = 2\n',
  'src/undocumented.ts': 'export function undocumented() {}\n',
  // Its own file re-exports what another file declares
  'src/reexported.ts':
    "/**\n * Is re-exported.\n */\nexport { declaredElsewhere as reexported } from './declares'\n",
  'src/declares.ts': 'export const declaredElsewhere = 1\n',
}

describe(checkLibsTsDoc.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>
  let result: LibsTsDocCheck

  beforeAll(() => {
    fixture = createFixtureRepo()
    for (const [file, code] of Object.entries(FILES)) {
      fs.outputFileSync(upath.join(fixture.root, 'libs/b', file), code)
    }
    fs.removeSync(upath.join(fixture.root, 'libs/b/src/bee.ts'))
    result = checkLibsTsDoc(fixture.root)
  }, 60_000)
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should read the summary of each export from the file that declares it, @ and all', () => {
    expect(
      result.exports.find((exported) => {
        return exported.name === 'documented'
      })
    ).toEqual({
      lib: 'b',
      name: 'documented',
      filepath: 'libs/b/src/documented.ts',
      hasOwnFile: true,
      summary: 'Is documented, with `@types/` in it.',
    })
    expect(
      result.exports.map((exported) => {
        return exported.name
      })
    ).not.toContain('OnlyAType')
  })

  it('should take a file named after an export that re-exports it as its own file', () => {
    expect(
      result.exports.find((exported) => {
        return exported.name === 'reexported'
      })
    ).toMatchObject({
      filepath: 'libs/b/src/reexported.ts',
      hasOwnFile: true,
      summary: 'Is re-exported.',
    })
  })

  it('should name the files of exports that have a file of their own and no summary', () => {
    expect(result.notDocumented).toEqual(['libs/a/src/one.ts', 'libs/a/src/two.ts', 'libs/b/src/undocumented.ts'])
  })

  it('should name the exports without a file of their own, all but those in a file with the ignore comment', () => {
    expect(result.notInDedicatedFile).toEqual(['libs/b => alpha.ts', 'libs/b => beta.ts'])
  })
})
