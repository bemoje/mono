import { Workspace } from '../Workspace'
import { afterAll } from 'vitest'
import { createLibIndexFiles } from '../createLibIndexFiles'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

// A lib that follows the rule, with what is left out or not read beside its exports
const FOLLOWS: Record<string, string> = {
  'src/index.ts': 'old index\n',
  'src/README.md': 'not a ts file\n',
  'src/a.ts': 'export const a = 1\n',
  // After a.ts by its name, before it by its file name: sorted by the name
  'src/a$b.ts': 'export const a$b = 1\n',
  'src/Cls.ts': 'export class Cls {}\nexport interface Cls { x: 1 }\n',
  'src/a.test.ts': 'test\n',
  'src/b.example.ts': 'export const example = 1\n',
  'src/helper/inner.ts': 'export const inner = 1\n',
  'src/helper/index.ts': 'export const index = 1\n',
  // An internal file exports its own name, of any kind, or nothing: not read for the index, nor the exports
  'src/internal/Shape.ts': 'export type Shape = 1\n',
  'src/internal/runs.ts': 'console.log(1)\n',
  'src/internal/types/Inner.ts': 'export interface Inner {}\n',
  'src/internal/other.test.ts': 'export const a = 1\nexport const b = 2\n',
  'src/tests/index.test.ts': 'test\n',
  'src/types/T.ts': 'export type T = 1\n',
  'src/types/index.ts': 'old index\n',
  'src/types/T.test.ts': 'test\n',
}

// A lib with each problem
const BREAKS: Record<string, string> = {
  'src/aType.ts': 'export type aType = 1\n',
  'src/differs.ts': 'export const other = 1\n',
  'src/foo.internal.ts': 'export const foo = 1\n',
  'src/none.ts': 'const none = 1\n',
  'src/onlyDefault.ts': 'export default 1\n',
  'src/same.ts': 'export const same = 1\n',
  'src/several.ts': 'export const several = 1\nexport const other = 2\n',
  'src/star.ts': "export * from './a'\n",
  'src/withOwnDefault.ts': 'export function withOwnDefault() {}\nexport default withOwnDefault\n',
  'src/withDefault.ts': 'export const withDefault = 1\nexport default 2\n',
  'src/defaultOnly.ts': 'export default function defaultOnly() {}\n',
  'src/types/Empty.ts': 'type Empty = 1\n',
  'src/types/aValue.ts': 'export const aValue = 1\n',
  'src/types/same.ts': 'export type same = 1\n',
  'src/internal/deep/withDefault.ts': 'export default function withDefault() {}\n',
  'src/internal/extra.ts': 'export const extra = 1\nexport type Other = 2\n',
  'src/internal/ok.ts': 'export const ok = 1\n',
  'src/internal/other.ts': 'export const different = 1\n',
  'src/internal/star.ts': "export * from './ok'\n",
}

const ONE_NAME_FIX =
  'A thing that only this file uses stays in it, without export; one that another file uses has a file of its own, named after it.'

describe(createLibIndexFiles.name, () => {
  const dirs: string[] = []
  const libWith = (files: Record<string, string>): Workspace => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'lib-index-')))
    dirs.push(root)
    for (const [file, code] of Object.entries(files)) {
      fs.outputFileSync(upath.join(root, 'libs/x', file), code)
    }
    return new Workspace({ path: 'libs/x', root, packageJson: { name: '@fix/x' } })
  }
  afterAll(() => {
    return dirs.forEach((dir) => {
      return fs.removeSync(dir)
    })
  })
  const follows = createLibIndexFiles(libWith(FOLLOWS))
  const breaks = createLibIndexFiles(libWith(BREAKS))

  it('should export each file of src/, then of src/types/, by its name, each folder sorted, and read no other', () => {
    expect(follows.indexTs).toBe(
      [
        "export { Cls } from './Cls'",
        "export { a } from './a'",
        "export { a$b } from './a$b'",
        "export type { T } from './types/T'",
        '',
      ].join('\n')
    )
  })

  it('should give each of those files an entry of the exports by its name, after the index', () => {
    expect(Object.entries(follows.exports)).toEqual([
      ['.', './src/index.ts'],
      ['./Cls', './src/Cls.ts'],
      ['./a', './src/a.ts'],
      ['./a$b', './src/a$b.ts'],
      ['./T', './src/types/T.ts'],
    ])
    expect(follows.problems).toEqual([])
  })

  it('should give a lib that exports nothing, and has no src/types/, an index that is a module', () => {
    const none = createLibIndexFiles(libWith({ 'src/only.ts': 'type A = 1\n' }))
    expect(none.indexTs).toBe('export {}\n')
    expect(none.exports).toEqual({ '.': './src/index.ts', './only': './src/only.ts' })

    // A lib without a src folder has no file to check
    expect(createLibIndexFiles(libWith({ 'README.md': 'x\n' })).problems).toEqual([])
  })

  it('should keep a file with a problem in the index by its own name, as the kind it is, and no other name', () => {
    // A misplaced file is re-exported as what it exports, so that the index loads; one that does not export its own
    // name has nothing to name, and is left out
    expect(breaks.indexTs).toBe(
      [
        "export type { aType } from './aType'",
        "export { same } from './same'",
        "export { several } from './several'",
        "export { withDefault } from './withDefault'",
        "export { withOwnDefault } from './withOwnDefault'",
        "export { aValue } from './types/aValue'",
        "export type { same } from './types/same'",
        '',
      ].join('\n')
    )
  })

  it('should give every file an entry of the exports, also one that exports nothing, and a shared name one', () => {
    expect(breaks.exports).toEqual({
      '.': './src/index.ts',
      './aType': './src/aType.ts',
      './defaultOnly': './src/defaultOnly.ts',
      './differs': './src/differs.ts',
      './foo.internal': './src/foo.internal.ts',
      './none': './src/none.ts',
      './onlyDefault': './src/onlyDefault.ts',
      './same': './src/types/same.ts',
      './several': './src/several.ts',
      './star': './src/star.ts',
      './withDefault': './src/withDefault.ts',
      './withOwnDefault': './src/withOwnDefault.ts',
      './Empty': './src/types/Empty.ts',
      './aValue': './src/types/aValue.ts',
    })
  })

  it('should name each file that is not one export named as the file, of the kind of its folder', () => {
    const notOne = (file: string, folder: string, kind: string, name: string, found: string) => {
      return {
        file,
        key: 'export',
        message: `${file}: a file in ${folder} is one export of the lib: a ${kind} named as the file (${name}), and nothing else: no default export. It exports: ${found}. ${ONE_NAME_FIX}`,
      }
    }
    const internal = (name: string, folder: string, exports: string) => {
      const file = `libs/x/src/internal/${folder}${name}.ts`
      return {
        file,
        key: 'export',
        message: `${file}: a file of a lib exports one name, the name of the file (${name}), and nothing else. It exports ${exports}. ${ONE_NAME_FIX}`,
      }
    }
    expect(breaks.problems).toEqual([
      {
        file: 'libs/x/src/aType.ts',
        key: 'export',
        message:
          'libs/x/src/aType.ts: aType is a type, and a type of a lib goes in src/types/. Move the file there.',
      },
      notOne('libs/x/src/defaultOnly.ts', 'src/', 'value', 'defaultOnly', 'a default export'),
      notOne('libs/x/src/differs.ts', 'src/', 'value', 'differs', 'other'),
      notOne('libs/x/src/foo.internal.ts', 'src/', 'value', 'foo.internal', 'foo'),
      notOne('libs/x/src/none.ts', 'src/', 'value', 'none', 'nothing'),
      notOne('libs/x/src/onlyDefault.ts', 'src/', 'value', 'onlyDefault', 'a default export'),
      notOne('libs/x/src/several.ts', 'src/', 'value', 'several', 'several, other'),
      notOne('libs/x/src/star.ts', 'src/', 'value', 'star', 'export * from'),
      notOne('libs/x/src/withDefault.ts', 'src/', 'value', 'withDefault', 'withDefault, a default export'),
      notOne(
        'libs/x/src/withOwnDefault.ts',
        'src/',
        'value',
        'withOwnDefault',
        'withOwnDefault, a default export'
      ),
      notOne('libs/x/src/types/Empty.ts', 'src/types/', 'type', 'Empty', 'nothing'),
      {
        file: 'libs/x/src/types/aValue.ts',
        key: 'export',
        message:
          'libs/x/src/types/aValue.ts: aValue is a value, and a value of a lib goes in src/. Move the file there.',
      },
      internal('withDefault', 'deep/', 'a default export, and not withDefault'),
      internal('extra', '', 'Other beside it'),
      internal('other', '', 'different, and not other'),
      internal('star', '', 'export * from, and not star'),
      {
        file: 'libs/x/package.json',
        key: 'exports["./same"]',
        message:
          'libs/x/package.json: exports: "./same" is the name of two files, libs/x/src/same.ts and libs/x/src/types/same.ts, and stands for the last of them only. Give each file of a lib a name of its own.',
      },
    ])
  })

  it('should give a test that loads every export of the index, from src/tests/', () => {
    expect(follows.indexTestTs).toContain("import * as EXPORTS from '../index'")
  })
})
