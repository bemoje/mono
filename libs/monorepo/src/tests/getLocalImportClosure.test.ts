import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getLocalImportClosure } from '../getLocalImportClosure'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

const FILES: Record<string, string | object> = {
  'package.json': { name: 'root', workspaces: ['libs/*', 'apps/*'] },
  'apps/tool/package.json': { name: 'tool' },
  'apps/tool/src/command.ts': [
    "import { helper } from './helper'",
    "import type { OnlyTypes } from './types'",
    "import { type AlsoOnlyTypes } from './moreTypes'",
    "import { fn } from '@fix/lib/fn'",
    "import whole from '@fix/lib'",
    "import ext from 'outside'",
    "import { missing } from './missing'",
    "export { again } from './reexported'",
    "export type { T } from './typeReexport'",
    "import './sideEffect'",
    "const lazy = () => import('./lazy')",
    "import { nothing } from '@fix/lib/notExported'",
    "// import { commented } from './commented'",
    'const text = "import { inString } from \'./inString\'"',
    "import type Required = require('./typeRequired')",
    "const required = require('./required.cjs')",
    '',
  ].join('\n'),
  'apps/tool/src/helper.ts': "import { command } from './command'\nexport const helper = 1\n",
  'apps/tool/src/types.ts': 'export type OnlyTypes = 1\n',
  'apps/tool/src/moreTypes.ts': 'export type AlsoOnlyTypes = 1\n',
  'apps/tool/src/reexported/index.ts': 'export const again = 1\n',
  'apps/tool/src/typeReexport.ts': 'export type T = 1\n',
  'apps/tool/src/sideEffect.ts': 'console.log(1)\n',
  'apps/tool/src/lazy.tsx': 'export const lazy = 1\n',
  'apps/tool/src/commented.ts': 'export const commented = 1\n',
  'apps/tool/src/inString.ts': 'export const inString = 1\n',
  'apps/tool/src/typeRequired.ts': 'export type Required = 1\n',
  'apps/tool/src/required.cjs': 'module.exports = 1\n',
  'libs/lib/package.json': { name: '@fix/lib', exports: { '.': './src/index.ts', './fn': './src/fn.ts' } },
  'libs/lib/src/index.ts': "export * from './fn'\n",
  'libs/lib/src/fn.ts': 'export const fn = 1\n',
  'libs/other/package.json': { name: '@fix/other' },
}

describe(getLocalImportClosure.name, () => {
  const root = upath.normalize(fs.realpathSync(fs.mkdtempSync(upath.join(os.tmpdir(), 'import-closure-'))))
  beforeAll(() => {
    for (const [file, content] of Object.entries(FILES)) {
      if (typeof content === 'string') {
        fs.outputFileSync(upath.join(root, file), content)
      } else {
        fs.outputJsonSync(upath.join(root, file), content)
      }
    }
  })
  afterAll(() => {
    return fs.removeSync(root)
  })

  it('should follow what runs: relative files, the exports of workspaces, re-exports, side effects, import() and require()', () => {
    expect(getLocalImportClosure(['apps/tool/src/command.ts'], root)).toEqual([
      'apps/tool/src/command.ts',
      'apps/tool/src/helper.ts',
      'apps/tool/src/lazy.tsx',
      // Braces of type names alone: with verbatimModuleSyntax, as this repo has, the module still runs
      'apps/tool/src/moreTypes.ts',
      'apps/tool/src/reexported/index.ts',
      'apps/tool/src/required.cjs',
      'apps/tool/src/sideEffect.ts',
      'libs/lib/src/fn.ts',
      'libs/lib/src/index.ts',
    ])
  })

  it('should take an absolute path and a file that is not there', () => {
    expect(getLocalImportClosure([upath.join(root, 'libs/lib/src/fn.ts'), 'not/there.ts'], root)).toEqual([
      'libs/lib/src/fn.ts',
    ])
  })

  it('should default to the repo of the current working directory', () => {
    expect(getLocalImportClosure(['libs/monorepo/src/getLocalImportClosure.ts'])).toContain(
      'libs/monorepo/src/getRepoRootDirpath.ts'
    )
  })
})
