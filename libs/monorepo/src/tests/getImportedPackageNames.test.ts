import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getImportedPackageNames } from '../getImportedPackageNames'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

// Built files as tsup writes them: ESM as for a lib, CommonJS as for the bundle of an app, and declaration files
const BUILT: Record<string, string> = {
  'index.js': [
    "import fs from 'node:fs'",
    "import path from 'path'",
    "import test from 'node:test'",
    "import { DatabaseSync } from 'node:sqlite'",
    "import { readFile } from 'fs/promises'",
    "import { ext } from 'ext-one'",
    "import { sub } from '@scope/pkg/sub'",
    "import { helper } from './chunk.js'",
    "// import { no } from 'in-a-line-comment'",
    'const text = "import { no } from \'in-a-string\'"',
    "export const lazy = () => import('not-installed/deep/file.js')",
    'export const all = [fs, path, test, DatabaseSync, readFile, ext, sub, helper, text]',
    '',
  ].join('\n'),
  'chunk.js': "import extTwo from 'ext-two'\nexport const helper = extTwo\n",
  'index.cjs':
    "const { rootDep } = require('root-dep')\nconst os = require('os')\nmodule.exports = { rootDep, os }\n",
  'index.d.ts': [
    '/**',
    ' * @example',
    ' * ```ts',
    " * import { no } from 'in-a-doc-comment'",
    ' * ```',
    ' */',
    "import type { Ext } from 'only-types'",
    "export declare const typed: Ext & import('@types-scope/inline').Inline",
    '',
  ].join('\n'),
  'index.d.cts': "import type { Ext } from 'only-types-cjs'\nexport declare const typed: Ext\n",
}

// dependency-cruiser takes seconds to load when every test file runs at once
describe(getImportedPackageNames.name, { timeout: 60_000 }, () => {
  let fixture: ReturnType<typeof createFixtureRepo>
  let dir: string

  beforeAll(() => {
    fixture = createFixtureRepo()
    dir = upath.join(fixture.root, 'libs/a')
    for (const [name, code] of Object.entries(BUILT)) {
      fs.outputFileSync(upath.join(dir, 'dist/lib', name), code)
    }
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should name the packages that the files import, sorted, whether they are installed or not', async () => {
    expect(await getImportedPackageNames(['dist/lib/index.js'], dir)).toEqual([
      '@scope/pkg',
      'ext-one',
      'ext-two',
      'not-installed',
    ])
  })

  it('should follow the relative imports of a file', async () => {
    expect(await getImportedPackageNames(['dist/lib/chunk.js'], dir)).toEqual(['ext-two'])
    expect(await getImportedPackageNames(['dist/lib/index.js'], dir)).toContain('ext-two')
  })

  it('should leave out the modules of node, and what only looks like an import', async () => {
    const names = await getImportedPackageNames(['dist/lib/index.js', 'dist/lib/index.d.ts'], dir)
    expect(names).toEqual([
      '@scope/pkg',
      '@types-scope/inline',
      'ext-one',
      'ext-two',
      'not-installed',
      'only-types',
    ])
  })

  it('should not follow an import into a package that node_modules links to a folder outside it', async () => {
    // How yarn installs a workspace of the repo: a link in node_modules to the workspace's own folder
    fs.ensureSymlinkSync(
      upath.join(fixture.root, 'libs/b'),
      upath.join(fixture.root, 'node_modules/@fix/b'),
      'junction'
    )
    fs.outputJsonSync(upath.join(fixture.root, 'libs/b/package.json'), { name: '@fix/b', main: 'src/index.ts' })
    fs.outputFileSync(
      upath.join(dir, 'dist/lib/linked.js'),
      "import { bee } from '@fix/b'\nexport const b = bee\n"
    )
    expect(await getImportedPackageNames(['dist/lib/linked.js'], dir)).toEqual(['@fix/b'])
  })

  it('should read CommonJS files', async () => {
    expect(await getImportedPackageNames(['dist/lib/index.cjs'], dir)).toEqual(['root-dep'])
  })

  it('should read the type imports of declaration files', async () => {
    expect(await getImportedPackageNames(['dist/lib/index.d.ts'], dir)).toEqual([
      '@types-scope/inline',
      'only-types',
    ])
    expect(await getImportedPackageNames(['dist/lib/index.d.cts'], dir)).toEqual(['only-types-cjs'])
  })

  it('should take absolute paths, and name each package once for all the files', async () => {
    const files = Object.keys(BUILT).map((name) => {
      return upath.join(dir, 'dist/lib', name)
    })
    expect(await getImportedPackageNames(files, dir)).toEqual([
      '@scope/pkg',
      '@types-scope/inline',
      'ext-one',
      'ext-two',
      'not-installed',
      'only-types',
      'only-types-cjs',
      'root-dep',
    ])
  })

  it('should default to the current working directory', async () => {
    expect(await getImportedPackageNames([upath.join(dir, 'dist/lib/index.cjs')])).toEqual(['root-dep'])
  })

  it('should name nothing for no files', async () => {
    expect(await getImportedPackageNames([], dir)).toEqual([])
  })

  it('should throw if dependency-cruiser returns its result as text', async () => {
    vi.doMock('dependency-cruiser', async (importOriginal) => {
      return {
        ...(await importOriginal<typeof import('dependency-cruiser')>()),
        cruise: async () => {
          return { output: 'text', exitCode: 0 }
        },
      }
    })
    try {
      await expect(getImportedPackageNames(['dist/lib/index.js'], dir)).rejects.toThrow(
        'Expected dependency-cruiser to return its result as an object.'
      )
    } finally {
      vi.doUnmock('dependency-cruiser')
    }
  })
})
