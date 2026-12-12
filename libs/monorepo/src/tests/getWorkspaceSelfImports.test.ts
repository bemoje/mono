import { Workspace } from '../Workspace'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getWorkspaceSelfImports } from '../getWorkspaceSelfImports'
import { it } from 'vitest'
import upath from 'upath'

describe(getWorkspaceSelfImports.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  /**
   * The self-imports of libs/a in a file with the given code, in a copy of the fixture. `at` is the text of the file
   * where the specifier is said to be.
   */
  const withFile = (relativePath: string, fileCode: string) => {
    const other = createFixtureRepo()
    try {
      const filepath = upath.join(other.root, 'libs/a/src', relativePath)
      fs.outputFileSync(filepath, fileCode)
      return getWorkspaceSelfImports(Workspace.read('libs/a', other.root)!)
        .filter((imp) => {
          return imp.filepath === filepath
        })
        .map(({ kind, code, withValue, specifierStart, specifierEnd }) => {
          const at = fileCode.slice(specifierStart, specifierEnd)
          return { kind, code, withValue, specifierStart, specifierEnd, at }
        })
    } finally {
      other.cleanup()
    }
  }

  it('should find imports of the own package name and suggest a relative import', () => {
    const filepath = upath.join(fixture.root, 'libs/a/src/nested/self.ts')
    const found = getWorkspaceSelfImports(Workspace.read('libs/a', fixture.root)!)
    expect(
      found.map(({ filepath, code, specifier, withValue }) => {
        return [filepath, code, specifier, withValue]
      })
    ).toEqual([
      // There is a source file named after the imported name.
      [filepath, "import { one } from '@fix/a'", '@fix/a', '../one'],
      // There is not, so it points at the index file.
      [filepath, "import { other as renamed } from '@fix/a'", '@fix/a', '../index'],
    ])
  })

  it('should give where the specifier is in the file, over more lines and with double quotes', () => {
    expect(
      withFile('multi.ts', 'import {\n  one,\n  type B,\n} from "@fix/a";\n\nexport const multi = one\n')
    ).toEqual([
      {
        kind: 'import',
        code: 'import {\n  one,\n  type B,\n} from "@fix/a";',
        withValue: './one',
        specifierStart: 34,
        specifierEnd: 40,
        at: '@fix/a',
      },
    ])
  })

  it('should find each of two on one line, an indented one, one with attributes and one with a comment inside', () => {
    const code = [
      "import { one } from '@fix/a'; import { two } from '@fix/a'",
      'if (true) {',
      '}',
      "  import { indented } from '@fix/a'",
      "import data from '@fix/a' with { type: 'json' }",
      'import {',
      '  // the one',
      '  one as again,',
      "} from '@fix/a'",
      '',
    ].join('\n')
    const found = withFile('tricky.ts', code)
    expect(
      found.map(({ withValue }) => {
        return withValue
      })
    ).toEqual(['./one', './two', './index', './index', './one'])
    expect(
      found.every(({ at }) => {
        return at === '@fix/a'
      })
    ).toBe(true)
  })

  it('should find a re-export and an import() of the own package, and point a namespace import at the index', () => {
    const code =
      "export { one } from '@fix/a'\nimport * as two from '@fix/a'\nexport const lazy = () => import('@fix/a')\n"
    expect(
      withFile('reexport.ts', code).map(({ kind, withValue }) => {
        return [kind, withValue]
      })
    ).toEqual([
      ['export', './one'],
      ['import', './index'],
      ['dynamic', './index'],
    ])
  })

  it('should not report imports of other workspaces', () => {
    expect(getWorkspaceSelfImports(Workspace.read('apps/app', fixture.root)!)).toEqual([])
    expect(getWorkspaceSelfImports(Workspace.read('libs/b', fixture.root)!)).toEqual([])
  })
})
