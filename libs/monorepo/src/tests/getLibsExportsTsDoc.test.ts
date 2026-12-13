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

  it('should read the summary of each value export from the file that declares it, @ and all', () => {
    expect(exports).toEqual([
      { lib: 'b', name: 'alpha', filepath: 'libs/b/src/several.ts', summary: 'Alpha.' },
      { lib: 'b', name: 'beta', filepath: 'libs/b/src/several.ts', summary: undefined },
      {
        lib: 'b',
        name: 'documented',
        filepath: 'libs/b/src/documented.ts',
        summary: 'Is documented, with `@types/` in it.',
      },
      { lib: 'b', name: 'reexported', filepath: 'libs/b/src/reexported.ts', summary: 'Is re-exported.' },
      { lib: 'b', name: 'undocumented', filepath: 'libs/b/src/undocumented.ts', summary: undefined },
    ])
  })
})
