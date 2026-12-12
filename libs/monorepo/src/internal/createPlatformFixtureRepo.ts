import { createFixtureRepo } from './createFixtureRepo'

const LIBS = ['clean', 'leaf', 'builtin', 'user', 'pkg', 'globals', 'onglobals', 'nodetypes', 'unnamed']

const lib = (name: string, files: Record<string, string>) => {
  return {
    [`libs/${name}/package.json`]: { name: `@fix/${name}` },
    [`libs/${name}/src/index.ts`]: `export * from './${name}'\n`,
    ...Object.fromEntries(
      Object.entries(files).map(([file, code]) => {
        return [`libs/${name}/src/${file}`, code]
      })
    ),
  }
}

// A package whose code for node requires 'fs' and whose code for a browser does not
const twoWayPackage = (name: string, packageJson: object) => {
  return {
    [`node_modules/${name}/package.json`]: { name, ...packageJson },
    [`node_modules/${name}/node.js`]: "exports.value = require('fs')\n",
    [`node_modules/${name}/browser.js`]: 'exports.value = 1\n',
    [`node_modules/${name}/index.d.ts`]: 'export declare const value: unknown\n',
  }
}

/**
 * The files of a small monorepo for tests of what ties a lib to node, by path relative to its root.
 *
 * - `@fix/clean`: imports three packages whose code for a browser reaches no built-in (by the `browser` condition of
 *   `exports`, by the `browser` main field and by the aliases of the `browser` field), a package that only has types,
 *   and `@fix/leaf`. Its test imports node:fs.
 * - `@fix/leaf`: imports `@fix/clean` as a type, a cycle of clean libs.
 * - `@fix/builtin`: imports node:util, fs as a type, and `@fix/user` as a type.
 * - `@fix/user`: imports `@fix/builtin` as a type, a cycle of libs tied to node.
 * - `@fix/pkg`: imports `deep-pkg` from two files, which reaches os and path through a file of its own, and events
 *   through another package. And `other-pkg`, which reaches fs, as a type only.
 * - `@fix/globals`: uses `process` and `Buffer`, which only node's types declare.
 * - `@fix/onglobals`: imports `@fix/globals`.
 * - `@fix/nodetypes`: imports, as types, a package whose types reference node's types, and a package whose types
 *   reference a file of them. And a file of its own references node's types.
 * - `@fix/unnamed`: imports a type of node's types by the name 'node'.
 */
const FILES: Record<string, string | object> = {
  'package.json': { name: 'fixture', workspaces: ['libs/*'] },
  'tsconfig.json': {
    extends: './tsconfig.paths.json',
    compilerOptions: {
      target: 'ESNext',
      module: 'ESNext',
      moduleResolution: 'Bundler',
      baseUrl: './',
      ignoreDeprecations: '6.0',
      types: ['node'],
      strict: true,
      skipLibCheck: true,
      noEmit: true,
    },
  },
  'tsconfig.paths.json': {
    compilerOptions: {
      paths: Object.fromEntries(
        LIBS.map((name) => {
          return [`@fix/${name}`, [`./libs/${name}/src/index.ts`]]
        })
      ),
    },
  },

  ...lib('clean', {
    'clean.ts': [
      "import type { Leaf } from '@fix/leaf'",
      "import type { OnlyTypes } from 'types-only'",
      "import { value as aliased } from 'alias-pkg'",
      "import { value as conditional } from 'cond-pkg'",
      "import { value as main } from 'main-pkg'",
      '',
      'export const clean: Leaf & OnlyTypes = String([aliased, conditional, main])',
      '',
    ].join('\n'),
    'clean.test.ts': "import fs from 'node:fs'\n\nfs.existsSync('.')\n",
  }),
  ...lib('leaf', {
    'leaf.ts':
      "import type { clean } from '@fix/clean'\n\nexport type Leaf = string\nexport type CleanOf = typeof clean\n",
  }),
  ...lib('builtin', {
    'builtin.ts': [
      "import type { Stats } from 'fs'",
      "import type { User } from '@fix/user'",
      "import { inspect } from 'node:util'",
      '',
      'export const builtin = (stats: Stats, user: User) => inspect([stats, user])',
      '',
    ].join('\n'),
  }),
  ...lib('user', {
    'user.ts':
      "import type { builtin } from '@fix/builtin'\n\nexport type User = string\nexport type BuiltinOf = typeof builtin\n",
  }),
  ...lib('pkg', {
    'pkg.ts': [
      "import type { Other } from 'other-pkg'",
      "import { deep } from 'deep-pkg'",
      '',
      'export const pkg: Other = deep',
      '',
    ].join('\n'),
    'pkg2.ts': "import { deep } from 'deep-pkg'\n\nexport const pkg2 = deep\n",
  }),
  ...lib('globals', {
    'globals.ts': [
      'export const cwd = (): string => process.cwd()',
      '',
      "export const bytes = Buffer.from('a')",
      '',
    ].join('\n'),
  }),
  ...lib('onglobals', {
    'onglobals.ts': "import { cwd } from '@fix/globals'\n\nexport const onglobals = cwd\n",
  }),
  ...lib('nodetypes', {
    'referencing.ts': '/// <reference types="node" />\nexport const referencing = 1\n',
    'nodetypes.ts': [
      "import type { Pathed } from 'pathed-pkg'",
      "import type { Typed } from 'typed-pkg'",
      '',
      'export type NodeTypes = Pathed | Typed',
      '',
    ].join('\n'),
  }),
  ...lib('unnamed', {
    'unnamed.ts': "import type { NodeThing } from 'node'\n\nexport type Unnamed = NodeThing\n",
  }),

  ...twoWayPackage('cond-pkg', {
    exports: { types: './index.d.ts', node: './node.js', browser: './browser.js', default: './node.js' },
  }),
  ...twoWayPackage('main-pkg', { main: 'node.js', browser: 'browser.js', types: 'index.d.ts' }),
  ...twoWayPackage('alias-pkg', {
    main: 'node.js',
    browser: { './node.js': './browser.js' },
    types: 'index.d.ts',
  }),
  'node_modules/types-only/package.json': { name: 'types-only', types: 'index.d.ts' },
  'node_modules/types-only/index.d.ts': 'export type OnlyTypes = string\n',

  'node_modules/deep-pkg/package.json': { name: 'deep-pkg', main: 'index.js', types: 'index.d.ts' },
  'node_modules/deep-pkg/index.js': "module.exports = require('./inner.js')\n",
  'node_modules/deep-pkg/inner.js': [
    "const os = require('os')",
    "const path = require('node:path')",
    "const events = require('dep-of-deep')",
    'exports.deep = [os, path, events]',
    '',
  ].join('\n'),
  'node_modules/deep-pkg/index.d.ts': 'export declare const deep: string\n',
  'node_modules/dep-of-deep/package.json': { name: 'dep-of-deep', main: 'index.js' },
  // os again, and back to deep-pkg: each is reached by the shortest chain only
  'node_modules/dep-of-deep/index.js':
    "module.exports = [require('events'), require('os'), require('deep-pkg')]\n",
  'node_modules/other-pkg/package.json': { name: 'other-pkg', main: 'index.js', types: 'index.d.ts' },
  'node_modules/other-pkg/index.js': "module.exports = require('fs')\n",
  'node_modules/other-pkg/index.d.ts': 'export type Other = string\n',

  'node_modules/typed-pkg/package.json': { name: 'typed-pkg', main: 'index.js' },
  'node_modules/typed-pkg/index.js': 'exports.typed = 1\n',
  'node_modules/@types/typed-pkg/package.json': { name: '@types/typed-pkg', types: 'index.d.ts' },
  'node_modules/@types/typed-pkg/index.d.ts': '/// <reference types="node" />\nexport type Typed = string\n',
  'node_modules/pathed-pkg/package.json': { name: 'pathed-pkg', main: 'index.js', types: 'index.d.ts' },
  'node_modules/pathed-pkg/index.js': 'exports.pathed = 1\n',
  'node_modules/pathed-pkg/index.d.ts':
    '/// <reference path="../@types/node/index.d.ts" />\nexport type Pathed = string\n',
  'node_modules/@types/node/package.json': { name: '@types/node', types: 'index.d.ts' },
  'node_modules/@types/node/index.d.ts': [
    'declare global {',
    '  var process: { cwd(): string }',
    '  var Buffer: { from(text: string): unknown }',
    '}',
    'export type NodeThing = string',
    '',
  ].join('\n'),
}

/**
 * Writes a small monorepo to a temporary directory, for tests of what ties a lib to node: see the files above.
 * Call `cleanup` when done.
 */
export function createPlatformFixtureRepo(): { root: string; cleanup: () => void } {
  return createFixtureRepo(FILES)
}
