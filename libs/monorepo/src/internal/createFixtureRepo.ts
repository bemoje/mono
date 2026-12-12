import fs from 'fs-extra'
import os from 'os'
import upath from 'upath'

/**
 * The files of a small monorepo for tests, by path relative to its root. An object is written as JSON.
 *
 * - libs/a (`@fix/a`): imports node:fs, ext-one, @scope/pkg and, as a type, @fix/b. Its test imports ext-two.
 * - libs/b (`@fix/b`): imports path and ext-two.
 * - apps/app (`app`): imports @fix/a and a file that does not exist.
 * - libs/not-a-workspace: matches the 'workspaces' patterns but has no package.json.
 */
const FILES: Record<string, string | object> = {
  'package.json': {
    name: 'fixture',
    workspaces: ['libs/*', 'apps/*'],
    dependencies: { 'root-dep': '^1.0.0' },
  },
  'tsconfig.json': {
    extends: './tsconfig.paths.json',
    compilerOptions: { target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler', baseUrl: './' },
  },
  'tsconfig.paths.json': {
    compilerOptions: {
      paths: { '@fix/a': ['./libs/a/src/index.ts'], '@fix/b': ['./libs/b/src/index.ts'] },
    },
  },

  'libs/a/package.json': {
    name: '@fix/a',
    dependencies: { 'ext-one': '^1.0.0', 'unused-dep': '^1.0.0' },
    devDependencies: { '@fix/b': 'workspace:^' },
    peerDependencies: {},
  },
  'libs/a/src/index.ts': "export * from './one'\nexport * from './two'\n",
  'libs/a/src/one.ts': [
    "import fs from 'node:fs'",
    "import { ext } from 'ext-one'",
    "import { two } from './two'",
    '',
    'export const one = [fs, ext, two]',
    '',
  ].join('\n'),
  'libs/a/src/two.ts': [
    "import type { B } from '@fix/b'",
    "import type { Shape } from 'only-types'",
    "import { sub } from '@scope/pkg/sub'",
    '',
    'export const two: B & Shape = String(sub)',
    '',
  ].join('\n'),
  'libs/a/src/one.test.ts': "import { one } from './one'\nimport tester from 'ext-two'\n\ntester(one)\n",
  'libs/a/src/thing.example.ts': "import { rootDep } from 'root-dep'\n\nrootDep()\n",
  'libs/a/src/nested/self.ts': [
    "import { one } from '@fix/a'",
    "import { other as renamed } from '@fix/a'",
    '',
    'export const self = [one, renamed]',
    '',
  ].join('\n'),

  'libs/b/package.json': { name: '@fix/b' },
  'libs/b/src/index.ts': "export * from './bee'\n",
  'libs/b/src/bee.ts': [
    "import path from 'path'",
    "import extTwo from 'ext-two'",
    '',
    'export type B = string',
    'export const bee = [path, extTwo]',
    '',
  ].join('\n'),

  'apps/app/package.json': { name: 'app', dependencies: { '@fix/a': 'workspace:^' } },
  'apps/app/src/main.ts': "import { one } from '@fix/a'\nimport './missing'\n\nconsole.log(one)\n",

  'libs/not-a-workspace/README.md': 'No package.json here.\n',

  'node_modules/ext-one/package.json': {
    name: 'ext-one',
    version: '1.2.3',
    main: 'index.js',
    types: 'index.d.ts',
  },
  'node_modules/ext-one/index.js': 'exports.ext = 1\n',
  'node_modules/ext-one/index.d.ts': 'export declare const ext: number\n',
  'node_modules/ext-two/package.json': { name: 'ext-two', version: '2.0.0', main: 'index.js' },
  'node_modules/ext-two/index.js': 'module.exports = () => {}\n',
  'node_modules/@types/ext-two/package.json': { name: '@types/ext-two', version: '2.1.0', types: 'index.d.ts' },
  'node_modules/@types/ext-two/index.d.ts':
    'declare const extTwo: (...args: unknown[]) => void\nexport default extTwo\n',
  'node_modules/@scope/pkg/package.json': {
    name: '@scope/pkg',
    version: '3.0.0',
    exports: { '.': './index.js', './sub': { types: './sub.d.ts', default: './sub.js' } },
  },
  'node_modules/@scope/pkg/index.js': 'exports.main = 1\n',
  'node_modules/@scope/pkg/sub.js': 'exports.sub = 1\n',
  'node_modules/@scope/pkg/sub.d.ts': 'export declare const sub: number\n',
  'node_modules/only-types/package.json': { name: 'only-types', version: '4.0.0', types: 'index.d.ts' },
  'node_modules/only-types/index.d.ts': 'export type Shape = string\n',
  'node_modules/root-dep/package.json': { name: 'root-dep', version: '1.0.0', main: 'index.js' },
  'node_modules/root-dep/index.js': 'exports.rootDep = () => {}\n',
}

/**
 * Writes a small monorepo to a temporary directory, for tests that need real files.
 * Call `cleanup` when done.
 *
 * @param files - The files to write, by path relative to the root. An object is written as JSON. Defaults to the
 * monorepo described above.
 */
export function createFixtureRepo(files: Record<string, string | object> = FILES): {
  root: string
  cleanup: () => void
} {
  const root = upath.normalize(fs.realpathSync(fs.mkdtempSync(upath.join(os.tmpdir(), 'monorepo-fixture-'))))

  for (const [filepath, content] of Object.entries(files)) {
    const absolute = upath.join(root, filepath)
    if (typeof content === 'string') {
      fs.outputFileSync(absolute, content)
    } else {
      fs.outputJsonSync(absolute, content, { spaces: 2 })
    }
  }

  return {
    root,
    cleanup: () => {
      return fs.removeSync(root)
    },
  }
}
