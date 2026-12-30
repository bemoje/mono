import type { Metafile } from 'esbuild'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findStrayImports } from '../../../src/lib/build/findStrayImports'
import fs from 'fs-extra'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), realpathSync: { native: vi.fn() } } }
})

type Import = Metafile['inputs'][string]['imports'][number]

const ROOT = upath.resolve('/repo')
const ENTRY = 'apps/a/src/main.ts'
const links = new Map<string, string>()
const missing = new Set<string>()

beforeEach(() => {
  links.clear()
  missing.clear()
  vi.mocked(fs.existsSync).mockImplementation((path) => {
    return !missing.has(String(path))
  })
  vi.mocked(fs.realpathSync.native).mockImplementation(((path: string) => {
    return links.get(path) ?? path
  }) as never)
})

/** What is wrong with a bundle: each file in it with what it imports, by the specifier. */
function findIn(bundle: Record<string, Record<string, string>>) {
  const files = new Set([...Object.keys(bundle), ...Object.values(bundle).flatMap(Object.values)])
  const inputs = [...files].map((file) => {
    const imports = Object.entries(bundle[file] ?? {}).map(([original, path]): Import => {
      return { path, original, kind: 'import-statement' }
    })
    return [file, { bytes: 1, imports }]
  })
  return findStrayImports(Object.fromEntries(inputs), {
    cwd: ROOT,
    workspaces: [
      { name: 'a', dirpath: `${ROOT}/apps/a` },
      { name: '@fix/b', dirpath: `${ROOT}/libs/b` },
    ],
  })
}

describe(findStrayImports.name, () => {
  it('should find nothing for own files, a workspace by its name, and packages', () => {
    const bundle = {
      [ENTRY]: { './x': 'apps/a/src/x.ts', '@fix/b/y': 'libs/b/src/y.ts', 'pkg': 'node_modules/pkg/index.js' },
      'libs/b/src/y.ts': { '../z': 'libs/b/z.ts', '@s/pkg': 'libs/b/node_modules/@s/pkg/index.js' },
      'node_modules/pkg/index.js': { '../other/x.js': 'node_modules/other/x.js' },
    }
    expect(findIn(bundle)).toEqual([])
  })

  it.each([
    ['another workspace', '../../../libs/b/src/y', 'libs/b/src/y.ts'],
    ['a package', '../../../node_modules/pkg/x.js', 'node_modules/pkg/x.js'],
    ['a file of the root', '../../../secret', 'secret.ts'],
    ['a file outside the repo', '/elsewhere/secret', '/elsewhere/secret.ts'],
  ])('should find a path that leads to %s', (_what, specifier, file) => {
    expect(findIn({ [ENTRY]: { [specifier]: file } })).toEqual([
      expect.stringContaining(`${ENTRY} imports "${specifier}", which is ${upath.resolve(ROOT, file)}`),
    ])
  })

  it('should find a file that a link leads to, imported by a path or by a name', () => {
    links.set(`${ROOT}/apps/a/src/x.ts`, `${ROOT}/libs/b/src/x.ts`)
    links.set(`${ROOT}/libs/b/src/y.ts`, '/elsewhere/y.ts')
    const found = findIn({ [ENTRY]: { './x': 'apps/a/src/x.ts', '@fix/b/y': 'libs/b/src/y.ts' } })
    expect(found).toEqual([expect.stringContaining('"./x"'), expect.stringContaining('/elsewhere/y.ts')])
  })

  it('should find a workspace that is reached by the name of another', () => {
    expect(findIn({ [ENTRY]: { '@fix/bc': 'libs/b/src/y.ts' } })).toHaveLength(1)
  })

  it('should find an entry that is in no workspace, and a module that is no file', () => {
    missing.add(`${ROOT}/made-up`)
    expect(findIn({ 'secret.ts': {}, [ENTRY]: { made: 'made-up' } })).toEqual([
      expect.stringContaining('"made"'),
      expect.stringContaining('/secret.ts is bundled'),
    ])
  })

  it('should read a file that a plugin of the bundler loads by its path', () => {
    const addon = `node-file:${ROOT}/apps/a/src/x.node`
    expect(findIn({ [ENTRY]: { './x.node': addon } })).toEqual([])
    expect(findIn({ [ENTRY]: { '../../x.node': `node-file:${ROOT}/apps/x.node` } })).toHaveLength(1)
  })

  it('should leave out what is not bundled', () => {
    const imports: Import[] = [{ path: 'execa', kind: 'import-statement', external: true }]
    expect(
      findStrayImports({ 'main.ts': { bytes: 1, imports } }, { cwd: ROOT, workspaces: [{ dirpath: ROOT }] })
    ).toEqual([])
  })
})
