import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import fs from 'node:fs'
import { noIndexImports } from '../src/noIndexImports'
import os from 'node:os'
import path from 'node:path'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

// The rule reads real packages from disk, so the test builds them: a workspace package linked into node_modules (as
// yarn links a workspace), an installed package, and packages whose package.json the rule cannot use. The real path:
// the rule compares real paths.
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'no-index-imports-')))
vitest.afterAll(() => {
  return removeWhenFree(root)
})

const write = (file: string, content: string) => {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
  fs.writeFileSync(path.join(root, file), content)
}
const link = (name: string, target: string) => {
  fs.mkdirSync(path.dirname(path.join(root, 'node_modules', name)), { recursive: true })
  fs.symlinkSync(path.join(root, target), path.join(root, 'node_modules', name), 'junction')
}

write(
  'packages/ws/package.json',
  JSON.stringify({
    name: '@fx/ws',
    exports: {
      '.': './src/index.ts',
      './a': './src/a.ts',
      './b': './src/b.ts',
      './c': './src/c.ts',
      './d': './src/d.ts',
      './e': './src/e.ts',
      './group': './src/group/index.ts',
      './literal': './src/literal.ts',
      './cycle': './src/cycle1.ts',
      './files/*': './src/*.ts',
      './conditional': { import: './src/inner.ts' },
    },
  })
)
write(
  'packages/ws/src/index.ts',
  [
    `export * from './a'`,
    `export * from './b.ts'`,
    `export * from './group'`,
    `export * from './literal'`,
    `export * from './cycle1'`,
    `export * from './missing'`,
    `export * from './broken'`,
    `export * from 'outside-package'`,
    `export { renamedSource as renamed } from './c'`,
    `export { sameName } from './c'`,
    `export { default as fromDefault } from './d'`,
    `export { notThere } from './e'`,
    `export { outsideName } from 'outside-package'`,
    `export * as ns from './e'`,
    `export const indexOwn = 1`,
    `const local = 1`,
    `export { local as indexLocal }`,
  ].join('\n')
)
write('packages/ws/src/a.ts', `export function a() {}\nexport const sameName = 'a'\n`)
write(
  'packages/ws/src/b.ts',
  [
    `export class B {}`,
    `export type T = string`,
    `export interface I {}`,
    `export enum E { x }`,
    `export namespace N {}`,
    `export namespace Outer.Inner {}`,
    `export declare function declared(): void`,
    `export const [destructured] = [1]`,
    `export const v1 = 1, v2 = 2`,
    `let bLocal = 1`,
    `export { bLocal }`,
    `export { bLocal as bAlias }`,
    `export type { T as TAlias }`,
  ].join('\n')
)
write('packages/ws/src/c.ts', `export const renamedSource = 1\nexport const sameName = 'c'\n`)
write('packages/ws/src/d.ts', `export default function () {}\nexport const dNamed = 1\n`)
write('packages/ws/src/e.ts', `export const eValue = 1\n`)
write('packages/ws/src/group/index.ts', `export * from './inner'\nexport * from '../d'\n`)
write('packages/ws/src/group/inner.ts', `export function inner() {}\n`)
write('packages/ws/src/literal.ts', `const value = 1\nexport { value as 'string-name' }\n`)
write('packages/ws/src/cycle1.ts', `export * from './cycle2'\nexport const cyc1 = 1\n`)
write('packages/ws/src/cycle2.ts', `export * from './cycle1'\nexport const cyc2 = 1\n`)
write('packages/ws/src/broken.ts', `export const = ;\n`)
write('packages/ws/src/self.ts', '')
link('@fx/ws', 'packages/ws')
link('ws-plain', 'packages/ws')

write('packages/no-exports/package.json', JSON.stringify({ name: '@fx/no-exports', main: './index.ts' }))
write('packages/no-exports/index.ts', `export * from './a'\n`)
write('packages/no-exports/a.ts', `export const a = 1\n`)
link('@fx/no-exports', 'packages/no-exports')

write('packages/bad-json/package.json', `{ "name": "@fx/bad-json", `)
link('@fx/bad-json', 'packages/bad-json')

write(
  'packages/no-index/package.json',
  JSON.stringify({ name: '@fx/no-index', exports: { '.': './src/missing.ts', './a': './src/a.ts' } })
)
write('packages/no-index/src/a.ts', `export const a = 1\n`)
link('@fx/no-index', 'packages/no-index')

// Installed, not linked: its real path is inside node_modules
write(
  'node_modules/installed/package.json',
  JSON.stringify({ name: 'installed', exports: { '.': './index.js', './a': './a.js' } })
)
write('node_modules/installed/index.js', `export * from './a.js'\n`)
write('node_modules/installed/a.js', `export const a = 1\n`)

write('app/file.ts', '')

const filename = path.join(root, 'app', 'file.ts')

const ruleTester = new RuleTester()

ruleTester.run('no-index-imports', noIndexImports, {
  valid: [
    { name: 'a relative import', filename, code: `import { a } from './a'` },
    { name: 'an import that already names a subpath', filename, code: `import { a } from '@fx/ws/a'` },
    { name: 'a node builtin', filename, code: `import fs from 'node:fs'` },
    { name: 'a package that is not there', filename, code: `import { a } from 'not-installed-anywhere'` },
    { name: 'an installed package, not a workspace', filename, code: `import { a } from 'installed'` },
    {
      name: 'a workspace importing itself',
      filename: path.join(root, 'packages', 'ws', 'src', 'self.ts'),
      code: `import { a } from '@fx/ws'`,
    },
    { name: 'a side effect import', filename, code: `import '@fx/ws'` },
    { name: 'default and namespace imports never move', filename, code: `import ws, * as all from '@fx/ws'` },
    {
      name: 'a name declared in the index itself',
      filename,
      code: `import { indexOwn, indexLocal } from '@fx/ws'`,
    },
    {
      name: 'a name renamed on the way, from a file with a subpath',
      filename,
      code: `import { renamed } from '@fx/ws'`,
    },
    {
      name: 'a name that is a default export further down',
      filename,
      code: `import { fromDefault } from '@fx/ws'`,
    },
    { name: 'a namespace export of the index', filename, code: `import { ns } from '@fx/ws'` },
    {
      name: 'names from a module that is missing, not relative, or does not have them',
      filename,
      code: `import { outsideName, notThere, unknownName } from '@fx/ws'`,
    },
    {
      name: 'a destructured or qualified declaration',
      filename,
      code: `import { destructured, Inner } from '@fx/ws'`,
    },
    { name: 'a package with no exports', filename, code: `import { a } from '@fx/no-exports'` },
    { name: 'a package.json that is not JSON', filename, code: `import { a } from '@fx/bad-json'` },
    { name: 'an index file that is missing', filename, code: `import { a } from '@fx/no-index'` },
  ],

  invalid: [
    {
      name: 'a declared function moves to its file, quotes and no semicolon as written',
      filename,
      code: `import { a } from '@fx/ws'`,
      errors: [{ messageId: 'no-index-import', data: { moves: `a from '@fx/ws/a'`, source: '@fx/ws' } }],
      output: `import { a } from '@fx/ws/a'`,
    },
    {
      name: 'double quotes, the semicolon and import attributes stay',
      filename,
      code: `import { a } from "@fx/ws" with { type: "ts" };`,
      errors: [{ messageId: 'no-index-import' }],
      output: `import { a } from "@fx/ws/a" with { type: "ts" };`,
    },
    {
      name: 'a package name with no scope',
      filename,
      code: `import { a } from 'ws-plain'`,
      errors: [{ messageId: 'no-index-import' }],
      output: `import { a } from 'ws-plain/a'`,
    },
    {
      name: 'a linted file that is not on disk',
      filename: path.join(root, 'app', 'not-on-disk.ts'),
      code: `import { a } from '@fx/ws'`,
      errors: [{ messageId: 'no-index-import' }],
      output: `import { a } from '@fx/ws/a'`,
    },
    {
      name: 'every kind of declaration and local export, all to one subpath: only the source changes',
      filename,
      code: `import { B, type I, E, N, declared, v2, bLocal, bAlias, TAlias } from '@fx/ws'`,
      errors: [{ messageId: 'no-index-import' }],
      output: `import { B, type I, E, N, declared, v2, bLocal, bAlias, TAlias } from '@fx/ws/b'`,
    },
    {
      name: 'a type import declaration',
      filename,
      code: `import type { T } from '@fx/ws'`,
      errors: [{ messageId: 'no-index-import' }],
      output: `import type { T } from '@fx/ws/b'`,
    },
    {
      name: 'the deepest file with a subpath: a directory index, when the declaring file has none',
      filename,
      code: `import { inner } from '@fx/ws'`,
      errors: [{ messageId: 'no-index-import' }],
      output: `import { inner } from '@fx/ws/group'`,
    },
    {
      name: 'a name that passes a directory index on its way from a file with a subpath',
      filename,
      code: `import { dNamed } from '@fx/ws'`,
      errors: [{ messageId: 'no-index-import' }],
      output: `import { dNamed } from '@fx/ws/d'`,
    },
    {
      name: 'a named re-export wins over an export * of the same name',
      filename,
      code: `import { sameName } from '@fx/ws'`,
      errors: [{ messageId: 'no-index-import' }],
      output: `import { sameName } from '@fx/ws/c'`,
    },
    {
      name: 'a name that is a string',
      filename,
      code: `import { 'string-name' as stringName } from '@fx/ws'`,
      errors: [{ messageId: 'no-index-import' }],
      output: `import { 'string-name' as stringName } from '@fx/ws/literal'`,
    },
    {
      name: 'a cycle of export * ends',
      filename,
      code: `import { cyc2 } from '@fx/ws'`,
      errors: [{ messageId: 'no-index-import' }],
      output: `import { cyc2 } from '@fx/ws/cycle'`,
    },
    {
      name: 'names to different subpaths are split, each to its own',
      filename,
      code: `import { a, inner as innerFn } from '@fx/ws';`,
      errors: [
        {
          messageId: 'no-index-import',
          data: { moves: `a from '@fx/ws/a', inner from '@fx/ws/group'`, source: '@fx/ws' },
        },
      ],
      output: [`import { a } from '@fx/ws/a';`, `import { inner as innerFn } from '@fx/ws/group';`].join('\n'),
    },
    {
      name: 'what cannot move stays on the index, in a declaration of its own',
      filename,
      code: `import ws, { a, indexOwn, type T } from "@fx/ws" with { type: "ts" }`,
      errors: [{ messageId: 'no-index-import' }],
      output: [
        `import ws from "@fx/ws" with { type: "ts" }`,
        `import { a } from "@fx/ws/a" with { type: "ts" }`,
        `import { indexOwn } from "@fx/ws" with { type: "ts" }`,
        `import type { T } from "@fx/ws/b" with { type: "ts" }`,
      ].join('\n'),
    },
    {
      name: 'a comment inside the declaration is reported and not fixed, so the comment is not lost',
      filename,
      code: [`import {`, `  a, // why a is needed`, `} from '@fx/ws'`].join('\n'),
      errors: [{ messageId: 'no-index-import' }],
      output: null,
    },
  ],
})
