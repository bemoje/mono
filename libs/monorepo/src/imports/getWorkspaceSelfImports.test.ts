import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getWorkspaceSelfImports } from './getWorkspaceSelfImports'
import { it } from 'vitest'
import { readWorkspace } from '../workspace/readWorkspace'
import upath from 'upath'

describe(getWorkspaceSelfImports.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => fixture.cleanup())

  it('should find imports of the own package name and suggest a relative import', () => {
    const filepath = upath.join(fixture.root, 'libs/a/src/nested/self.ts')
    expect(getWorkspaceSelfImports(readWorkspace('libs/a', fixture.root)!)).toEqual([
      // There is a source file named after the imported name.
      {
        filepath,
        statement: "import { one } from '@fix/a'",
        fixedStatement: "import { one } from '../one'",
        replaceValue: '@fix/a',
        withValue: '../one',
      },
      // There is not, so it points at the index file.
      {
        filepath,
        statement: "import { other as renamed } from '@fix/a'",
        fixedStatement: "import { other as renamed } from '../index'",
        replaceValue: '@fix/a',
        withValue: '../index',
      },
    ])
  })

  it('should give the statement as it is in the file, over more lines and with double quotes, and fix only its specifier', () => {
    const other = createFixtureRepo()
    try {
      const filepath = upath.join(other.root, 'libs/a/src/multi.ts')
      const statement = 'import {\n  one,\n  type B,\n} from "@fix/a";'
      fs.outputFileSync(filepath, `${statement}\n\nexport const multi = one\n`)
      expect(getWorkspaceSelfImports(readWorkspace('libs/a', other.root)!)).toContainEqual({
        filepath,
        statement,
        fixedStatement: 'import {\n  one,\n  type B,\n} from "./one";',
        replaceValue: '@fix/a',
        withValue: './one',
      })
    } finally {
      other.cleanup()
    }
  })

  it('should start the suggested import with "./" for a file in the same directory', () => {
    const other = createFixtureRepo()
    try {
      const filepath = upath.join(other.root, 'libs/a/src/beside.ts')
      fs.outputFileSync(filepath, "import { one } from '@fix/a'\n\nexport const beside = one\n")
      expect(getWorkspaceSelfImports(readWorkspace('libs/a', other.root)!)).toContainEqual({
        filepath,
        statement: "import { one } from '@fix/a'",
        fixedStatement: "import { one } from './one'",
        replaceValue: '@fix/a',
        withValue: './one',
      })
    } finally {
      other.cleanup()
    }
  })

  it('should not report imports of other workspaces', () => {
    expect(getWorkspaceSelfImports(readWorkspace('apps/app', fixture.root)!)).toEqual([])
    expect(getWorkspaceSelfImports(readWorkspace('libs/b', fixture.root)!)).toEqual([])
  })
})
