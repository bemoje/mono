import type { Workspace } from './Workspace'
import { afterAll } from 'vitest'
import { createLibIndexFiles } from './createLibIndexFiles'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

const FILES: Record<string, string> = {
  'src/index.ts': 'old index\n',
  'src/a.ts': 'export const a = 1\n',
  'src/a-b.ts': 'export const ab = 1\n',
  'src/main.ts': 'console.log(1)\n',
  'src/sub/index.ts': "export * from './inner'\n",
  'src/sub/inner.ts': 'export const inner = 1\n',
  'src/subway.ts': 'export const subway = 1\n',
  'src/a.test.ts': 'test\n',
  'src/b.example.ts': 'export const example = 1\n',
  'src/internal/helper.ts': 'export default 1\n',
}

describe(createLibIndexFiles.name, () => {
  const dir = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'lib-index-')))
  for (const [file, code] of Object.entries(FILES)) {
    fs.outputFileSync(upath.join(dir, file), code)
  }
  const workspace: Workspace = {
    name: '@fix/x',
    path: dir,
    relativePath: 'libs/x',
    origin: 'libs',
    packageJson: {},
  }
  afterAll(() => fs.removeSync(dir))

  it('should export every file that exports something, and every folder with an index of its own', () => {
    expect(createLibIndexFiles(workspace).indexTs).toBe(
      [
        "export * from './sub'",
        "export * from './a'",
        "export * from './a-b'",
        "export * from './subway'",
        '',
      ].join('\n')
    )
  })

  it('should give every file and folder an entry of the exports, also a file that exports nothing', () => {
    expect(createLibIndexFiles(workspace).exports).toEqual({
      '.': './src/index.ts',
      './sub': './src/sub/index.ts',
      './a': './src/a.ts',
      './a-b': './src/a-b.ts',
      './main': './src/main.ts',
      './subway': './src/subway.ts',
    })
  })

  it('should leave out each file with a prefix of what is not published or internal, and each such folder', () => {
    const names = ['test', 'example', 'benchmark', 'temp', 'internal']
    const left = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'lib-index-left-')))
    try {
      fs.outputFileSync(upath.join(left, 'src/kept.ts'), 'export const kept = 1\n')
      for (const name of names) {
        fs.outputFileSync(upath.join(left, `src/file.${name}.ts`), 'export const x = 1\n')
        fs.outputFileSync(upath.join(left, `src/${name}/file.ts`), 'export const x = 1\n')
      }
      // A name that is neither a prefix nor internal is kept: old code is deleted, not kept in a folder, and examples/
      // is a folder of the workspace, beside src
      fs.outputFileSync(upath.join(left, 'src/old/inOld.ts'), 'export const inOld = 1\n')
      fs.outputFileSync(upath.join(left, 'src/examples/inExamples.ts'), 'export const inExamples = 1\n')
      const { indexTs, exports } = createLibIndexFiles({ ...workspace, path: left })
      expect(indexTs).toBe(
        "export * from './examples/inExamples'\nexport * from './kept'\nexport * from './old/inOld'\n"
      )
      expect(exports).toEqual({
        '.': './src/index.ts',
        './inExamples': './src/examples/inExamples.ts',
        './kept': './src/kept.ts',
        './inOld': './src/old/inOld.ts',
      })
    } finally {
      fs.removeSync(left)
    }
  })

  it('should give a lib that exports nothing an index that is a module, and not an empty file', () => {
    const none = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'lib-index-none-')))
    try {
      fs.outputFileSync(upath.join(none, 'src/types.ts'), 'type A = 1\n')
      expect(createLibIndexFiles({ ...workspace, path: none }).indexTs).toBe('export {}\n')
    } finally {
      fs.removeSync(none)
    }
  })

  it('should name each entry of the exports that two files or folders share, which stands for the last only', () => {
    const same = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'lib-index-same-')))
    try {
      fs.outputFileSync(upath.join(same, 'src/one/types.ts'), 'export type A = 1\n')
      fs.outputFileSync(upath.join(same, 'src/two/types.ts'), 'export type B = 1\n')
      fs.outputFileSync(upath.join(same, 'src/sub/index.ts'), 'export const sub = 1\n')
      fs.outputFileSync(upath.join(same, 'src/sub.ts'), 'export const file = 1\n')
      fs.outputFileSync(upath.join(same, 'src/alone.ts'), 'export const alone = 1\n')
      const { exports, problems } = createLibIndexFiles({ ...workspace, path: same })
      expect(exports).toEqual({
        '.': './src/index.ts',
        './sub': './src/sub.ts',
        './alone': './src/alone.ts',
        './types': './src/two/types.ts',
      })
      expect(problems).toEqual([
        {
          file: 'libs/x/package.json',
          key: 'exports["./sub"]',
          message:
            'libs/x/package.json: exports: "./sub" is the name of 2 files (src/sub/index.ts, src/sub.ts), and stands for the last of them only. Give each file of a lib a name of its own.',
        },
        {
          file: 'libs/x/package.json',
          key: 'exports["./types"]',
          message:
            'libs/x/package.json: exports: "./types" is the name of 2 files (src/one/types.ts, src/two/types.ts), and stands for the last of them only. Give each file of a lib a name of its own.',
        },
      ])
      expect(createLibIndexFiles(workspace).problems).toEqual([])
    } finally {
      fs.removeSync(same)
    }
  })

  it('should give a test that loads every export of the index', () => {
    expect(createLibIndexFiles(workspace).indexTestTs).toContain("import * as EXPORTS from './index'")
  })
})
