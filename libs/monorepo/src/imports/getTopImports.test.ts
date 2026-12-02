import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getAllImports } from './getAllImports'
import { getTopImports } from './getTopImports'
import { getWorkspaces } from '../workspace/getWorkspaces'
import { it } from 'vitest'
import pathe from 'pathe'

describe(getTopImports.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>
  let imports: ReturnType<typeof getAllImports>

  beforeAll(() => {
    fixture = createFixtureRepo()
    fs.outputFileSync(
      pathe.join(fixture.root, 'libs/b/src/more.ts'),
      [
        "import type { one } from '@fix/a'",
        "import * as extTwo from 'ext-two'",
        "import { x, y } from 'ext-one'",
        "import { local } from './bee'",
        '',
      ].join('\n')
    )
    fs.outputFileSync(pathe.join(fixture.root, 'libs/b/src/index.ts'), "import { left } from 'out-of-the-count'\n")
    imports = getAllImports(getWorkspaces(fixture.root))
  })
  afterAll(() => fixture.cleanup())

  it('should count each import of a package by name, type and namespace imports as plain ones, most first', () => {
    const top = getTopImports(imports)
    expect(top[0]).toEqual({ count: 3, code: "import { one } from '@fix/a'" })
    expect(top).toContainEqual({ count: 2, code: "import extTwo from 'ext-two'" })
    expect(top).toContainEqual({ count: 1, code: "import { x } from 'ext-one'" })
    expect(top).toContainEqual({ count: 1, code: "import { y } from 'ext-one'" })
    expect(top.map(({ code }) => code).join('\n')).not.toMatch(/\.\/bee|\.\/two|out-of-the-count/)
  })

  it('should give the first n, and leave out what normalize makes empty', () => {
    expect(getTopImports(imports, 1)).toHaveLength(1)
    const top = getTopImports(imports, 50, (line) => (line.includes('@fix/a') ? '' : line))
    expect(top.map(({ code }) => code).join('\n')).not.toContain('@fix/a')
  })
})
