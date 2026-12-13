import type { LibExportTsDoc } from '../types/LibExportTsDoc'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getLibsExportsTsDoc } from '../getLibsExportsTsDoc'
import { it } from 'vitest'
import upath from 'upath'

// libs/b of the fixture: an export documented in its own file, one without TSDoc, two that share a file, and one that
// its own file re-exports from another
const FILES: Record<string, string> = {
  'src/index.ts': [
    "export * from './documented'",
    "export * from './several'",
    "export * from './undocumented'",
    "export * from './reexported'",
    '',
  ].join('\n'),
  'src/documented.ts': '/**\n * Is documented, with `@types/` in it.\n */\nexport function documented() {}\n',
  'src/several.ts':
    '/** Alpha. */\nexport const alpha = 1\nexport const beta = 2\nexport type OnlyAType = string\n',
  'src/undocumented.ts': 'export function undocumented() {}\n',
  'src/reexported.ts':
    "/**\n * Is re-exported.\n */\nexport { declaredElsewhere as reexported } from './declares'\n",
  'src/declares.ts': 'export const declaredElsewhere = 1\n',
}

describe(getLibsExportsTsDoc.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>
  let exports: LibExportTsDoc[]

  beforeAll(() => {
    fixture = createFixtureRepo()
    for (const [file, code] of Object.entries(FILES)) {
      fs.outputFileSync(upath.join(fixture.root, 'libs/b', file), code)
    }
    fs.removeSync(upath.join(fixture.root, 'libs/b/src/bee.ts'))
    exports = getLibsExportsTsDoc(fixture.root).filter((exported) => {
      return exported.lib === 'b'
    })
  }, 60_000)
  afterAll(() => {
    return fixture.cleanup()
  })

  const exportOf = (name: string) => {
    return exports.find((exported) => {
      return exported.name === name
    })
  }

  it('should list the value exports of a lib, and no type, sorted by name', () => {
    expect(
      exports.map((exported) => {
        return exported.name
      })
    ).toEqual(['alpha', 'beta', 'documented', 'reexported', 'undocumented'])
  })

  it('should read the summary of an export from the file named after it, @ and all', () => {
    expect(exportOf('documented')).toEqual({
      lib: 'b',
      name: 'documented',
      filepath: 'libs/b/src/documented.ts',
      summary: 'Is documented, with `@types/` in it.',
    })
  })

  it('should give no summary to an export without TSDoc, also beside a documented one in a file not named after it', () => {
    expect(exportOf('alpha')).toMatchObject({ filepath: 'libs/b/src/several.ts', summary: 'Alpha.' })
    expect(exportOf('beta')).toMatchObject({ filepath: 'libs/b/src/several.ts', summary: undefined })
    expect(exportOf('undocumented')).toMatchObject({ filepath: 'libs/b/src/undocumented.ts', summary: undefined })
  })

  it('should read a re-exported name from the file named after it, not from the one that declares it', () => {
    expect(exportOf('reexported')).toMatchObject({
      filepath: 'libs/b/src/reexported.ts',
      summary: 'Is re-exported.',
    })
  })
})
