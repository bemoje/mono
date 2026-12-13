import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import fs from 'node:fs'
import { noSelfImports } from '../noSelfImports'
import os from 'node:os'
import path from 'node:path'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

// The rule reads the package.json above the linted file, so the test makes packages on disk: one with `exports`, and
// one without
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'no-self-imports-')))
vitest.afterAll(() => {
  return fs.rmSync(root, { recursive: true, force: true })
})

const write = (file: string, content: string) => {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
  fs.writeFileSync(path.join(root, file), content)
}

write(
  'pkg/package.json',
  JSON.stringify({
    name: '@fx/pkg',
    exports: {
      '.': './src/index.ts',
      './foo': './src/foo.ts',
      './bar': './src/bar.ts',
      './cond': { import: './x' },
    },
  })
)
write('pkg/src/index.ts', `export * from './foo'\nexport * from './bar'\nexport const inIndex = 1\n`)
write('pkg/src/foo.ts', `export const foo = 1\n`)
write('pkg/src/bar.ts', `export const bar = 1\n`)
write('app/package.json', JSON.stringify({ name: 'app' }))

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { tsconfigRootDir: root } } })
const error = (source: string) => {
  return { messageId: 'self-import', data: { source } } as const
}
const inPkg = path.join(root, 'pkg/src/lib/user.ts')
const inApp = path.join(root, 'app/src/main.ts')

ruleTester.run('no-self-imports', noSelfImports, {
  valid: [
    { code: `import { foo } from '../foo'`, filename: inPkg },
    // Another package, one whose name starts with this one's, and a computed import
    { code: `import { other } from '@fx/other'`, filename: inPkg },
    { code: `import { x } from '@fx/pkg-two'`, filename: inPkg },
    { code: `const m = await import(name)`, filename: inPkg },
    { code: `import { foo } from '@fx/pkg'`, filename: inApp },
  ],
  invalid: [
    // The file of the one name, the same quotes
    {
      code: `import { foo } from "@fx/pkg"`,
      filename: inPkg,
      errors: [error('@fx/pkg')],
      output: `import { foo } from "../foo"`,
    },
    {
      code: `import { foo as renamed } from '@fx/pkg'`,
      filename: path.join(root, 'pkg/src/user.ts'),
      errors: [error('@fx/pkg')],
      output: `import { foo as renamed } from './foo'`,
    },
    // Names of two files, a name of the index, and a namespace: the index
    {
      code: `import { foo, bar } from '@fx/pkg'`,
      filename: inPkg,
      errors: [error('@fx/pkg')],
      output: `import { foo, bar } from '../index'`,
    },
    {
      code: `import { inIndex } from '@fx/pkg'`,
      filename: inPkg,
      errors: [error('@fx/pkg')],
      output: `import { inIndex } from '../index'`,
    },
    {
      code: `import * as pkg from '@fx/pkg'`,
      filename: inPkg,
      errors: [error('@fx/pkg')],
      output: `import * as pkg from '../index'`,
    },
    // A subpath
    {
      code: `import type { Bar } from '@fx/pkg/bar'`,
      filename: inPkg,
      errors: [error('@fx/pkg/bar')],
      output: `import type { Bar } from '../bar'`,
    },
    // Every way to load a module
    {
      code: `export { foo } from '@fx/pkg'\nexport * from '@fx/pkg/bar'`,
      filename: inPkg,
      errors: [error('@fx/pkg'), error('@fx/pkg/bar')],
      output: `export { foo } from '../foo'\nexport * from '../bar'`,
    },
    {
      code: `await import('@fx/pkg/foo')\nrequire('@fx/pkg/foo')\nimport x = require('@fx/pkg/foo')`,
      filename: inPkg,
      errors: [error('@fx/pkg/foo'), error('@fx/pkg/foo'), error('@fx/pkg/foo')],
      output: `await import('../foo')\nrequire('../foo')\nimport x = require('../foo')`,
    },
    // No file to point at: a subpath with conditions, one not in `exports`, and a package without `exports`
    { code: `import { c } from '@fx/pkg/cond'`, filename: inPkg, errors: [error('@fx/pkg/cond')], output: null },
    {
      code: `import { m } from '@fx/pkg/missing'`,
      filename: inPkg,
      errors: [error('@fx/pkg/missing')],
      output: null,
    },
    { code: `import { a } from 'app'`, filename: inApp, errors: [error('app')], output: null },
  ],
})
