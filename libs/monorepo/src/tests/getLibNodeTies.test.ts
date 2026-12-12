import type { NodeTie } from '../types/NodeTie'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createPlatformFixtureRepo } from '../internal/createPlatformFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getLibNodeTies } from '../getLibNodeTies'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'
import upath from 'upath'

const NOT_FOUND_IN_TYPES = (name: string) => {
  return expect.stringContaining(`Cannot find name '${name}'.`)
}

const deepPkg = (file: string): NodeTie[] => {
  return [
    {
      kind: 'package',
      file,
      package: 'deep-pkg',
      builtin: 'events',
      chain: [file, 'deep-pkg/index.js', 'deep-pkg/inner.js', 'dep-of-deep/index.js', 'events'],
    },
    {
      kind: 'package',
      file,
      package: 'deep-pkg',
      builtin: 'os',
      chain: [file, 'deep-pkg/index.js', 'deep-pkg/inner.js', 'os'],
    },
    {
      kind: 'package',
      file,
      package: 'deep-pkg',
      builtin: 'path',
      chain: [file, 'deep-pkg/index.js', 'deep-pkg/inner.js', 'path'],
    },
  ]
}

// What every lib of the fixture that loads no node's types is tied by
const EXPECTED: Record<string, NodeTie[]> = {
  '@fix/builtin': [
    { kind: 'builtin', file: 'libs/builtin/src/builtin.ts', builtin: 'fs', typeOnly: true },
    { kind: 'builtin', file: 'libs/builtin/src/builtin.ts', builtin: 'util', typeOnly: false },
    { kind: 'lib', file: 'libs/builtin/src/builtin.ts', lib: '@fix/user' },
  ],
  '@fix/clean': [],
  '@fix/globals': [
    { kind: 'typecheck', file: 'libs/globals/src/globals.ts', line: 1, message: NOT_FOUND_IN_TYPES('process') },
    { kind: 'typecheck', file: 'libs/globals/src/globals.ts', line: 3, message: NOT_FOUND_IN_TYPES('Buffer') },
  ],
  '@fix/leaf': [],
  '@fix/onglobals': [{ kind: 'lib', file: 'libs/onglobals/src/onglobals.ts', lib: '@fix/globals' }],
  '@fix/pkg': [...deepPkg('libs/pkg/src/pkg.ts'), ...deepPkg('libs/pkg/src/pkg2.ts')],
  '@fix/user': [{ kind: 'lib', file: 'libs/user/src/user.ts', lib: '@fix/builtin' }],
}

describe(getLibNodeTies.name, () => {
  let fixture: ReturnType<typeof createPlatformFixtureRepo>
  beforeAll(() => {
    fixture = createPlatformFixtureRepo()
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should tell, for every lib, what ties it to node, also when node types are loaded for some of them', async () => {
    const ties = await getLibNodeTies({ root: fixture.root })
    expect(Object.fromEntries(ties)).toEqual({
      ...EXPECTED,
      '@fix/nodetypes': [
        { kind: 'node-types', referrers: ['@types/typed-pkg', 'libs/nodetypes/src/referencing.ts', 'pathed-pkg'] },
      ],
      '@fix/unnamed': [{ kind: 'node-types', referrers: [] }],
    })
  })

  it('should typecheck all the libs at once when no node types are loaded for any of them', async () => {
    const workspaces = getWorkspaces(fixture.root).filter((ws) => {
      return !['@fix/nodetypes', '@fix/unnamed'].includes(ws.name)
    })
    const ties = await getLibNodeTies({ root: fixture.root, workspaces })
    expect(Object.fromEntries(ties)).toEqual(EXPECTED)
  })

  it('should list only the workspaces in the libs folder', async () => {
    const ties = await getLibNodeTies({ workspaces: [] })
    expect(ties.size).toBe(0)
  })

  it('should throw when the compiler options are not valid, rather than trust the typecheck', async () => {
    const other = createPlatformFixtureRepo()
    try {
      // TypeScript 6 refuses baseUrl unless told that the deprecation is known
      fs.outputJsonSync(upath.join(other.root, 'tsconfig.json'), {
        extends: './tsconfig.paths.json',
        compilerOptions: { baseUrl: './' },
      })
      await expect(getLibNodeTies({ root: other.root })).rejects.toThrow(
        /^The typecheck without node's types cannot run:\nOption 'baseUrl' is deprecated/
      )
    } finally {
      other.cleanup()
    }
  })

  it('should analyze a repo that has no tsconfig.json, with the default compiler options', async () => {
    const other = createPlatformFixtureRepo()
    try {
      fs.removeSync(upath.join(other.root, 'tsconfig.json'))
      const ties = await getLibNodeTies({ root: other.root })
      expect(ties.get('@fix/builtin')).toContainEqual(
        expect.objectContaining({ kind: 'builtin', builtin: 'util' })
      )
      // Only the paths of the tsconfig resolve the imports of other libs
      expect(ties.get('@fix/clean')).toContainEqual(
        expect.objectContaining({ kind: 'typecheck', message: expect.stringContaining("'@fix/leaf'") })
      )
    } finally {
      other.cleanup()
    }
  })
})
