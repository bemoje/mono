import * as vitest from 'vitest'
import { Linter } from 'eslint'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { bemojePlugin } from '../src/bemojePlugin'
import { cachedPackageJson } from '../src/internal/cachedPackageJson'
import fs from 'node:fs'
import { noSelfImports } from '../src/noSelfImports'
import os from 'node:os'
import path from 'node:path'
import { readPackageJson } from '../src/internal/readPackageJson'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

// The rule reads the package.json above the linted file, so the test makes packages on disk. The real path: the rule
// resolves the file's path.
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'no-self-imports-')))
vitest.afterAll(() => {
  return removeWhenFree(root)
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
      './gone': './src/gone.ts',
    },
  })
)
write('pkg/src/index.ts', `export * from './foo'\nexport * from './bar'\nexport const inIndex = 1\n`)
write('pkg/src/foo.ts', `export const foo = 1\nexport type FooOptions = {}\n`)
write('pkg/src/bar.ts', `export const bar = 1\n`)
write('pkg/src/nameless/package.json', JSON.stringify({ type: 'module' }))
write('pkg/src/scalar/package.json', '42')
write('pkg/src/broken/package.json', `{ "name": `)
write('one/package.json', JSON.stringify({ name: 'one', exports: './src/index.ts' }))
write('one/src/index.ts', `export const one = 1\n`)
write('app/package.json', JSON.stringify({ name: 'app' }))

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { tsconfigRootDir: root } } })
const error = (source: string) => {
  return { messageId: 'self-import', data: { source } } as const
}
const inPkg = path.join(root, 'pkg/src/lib/user.ts')

ruleTester.run('no-self-imports', noSelfImports, {
  valid: [
    { name: 'a relative import', filename: inPkg, code: `import { foo } from '../foo'` },
    { name: 'another package', filename: inPkg, code: `import { other } from '@fx/other'` },
    { name: 'a package whose name starts with the own', filename: inPkg, code: `import { x } from '@fx/pkg-two'` },
    { name: 'an import() of an expression', filename: inPkg, code: `const m = await import(name)` },
    { name: 'a call of a function that is not require', filename: inPkg, code: `load('@fx/pkg')` },
    {
      name: 'the package from a file of another package',
      filename: path.join(root, 'app/src/main.ts'),
      code: `import { foo } from '@fx/pkg'`,
    },
    {
      name: 'a file with no package.json above it',
      filename: path.join(root, 'lone/file.ts'),
      code: `import { foo } from '@fx/pkg'`,
    },
    {
      name: 'a file under a package.json that is not JSON, nearer than its package',
      filename: path.join(root, 'pkg/src/broken/user.ts'),
      code: `import { foo } from '@fx/pkg'`,
    },
  ],
  invalid: [
    {
      name: 'the name of one file, in the same quotes',
      filename: inPkg,
      code: `import { foo } from "@fx/pkg"`,
      errors: [error('@fx/pkg')],
      output: `import { foo } from "../foo"`,
    },
    {
      name: 'a renamed name, from a sibling',
      filename: path.join(root, 'pkg/src/user.ts'),
      code: `import { foo as renamed } from '@fx/pkg'`,
      errors: [error('@fx/pkg')],
      output: `import { foo as renamed } from './foo'`,
    },
    {
      name: 'a value and a type of one file',
      filename: inPkg,
      code: `import { foo, type FooOptions } from '@fx/pkg'`,
      errors: [error('@fx/pkg')],
      output: `import { foo, type FooOptions } from '../foo'`,
    },
    {
      name: 'a type-only import',
      filename: inPkg,
      code: `import type { foo } from '@fx/pkg'`,
      errors: [error('@fx/pkg')],
      output: `import type { foo } from '../foo'`,
    },
    {
      name: 'names of two files: the index',
      filename: inPkg,
      code: `import { foo, bar } from '@fx/pkg'`,
      errors: [error('@fx/pkg')],
      output: `import { foo, bar } from '../index'`,
    },
    {
      name: 'a name of the index itself',
      filename: inPkg,
      code: `import { inIndex } from '@fx/pkg'`,
      errors: [error('@fx/pkg')],
      output: `import { inIndex } from '../index'`,
    },
    {
      name: 'a namespace import: the index',
      filename: inPkg,
      code: `import * as pkg from '@fx/pkg'`,
      errors: [error('@fx/pkg')],
      output: `import * as pkg from '../index'`,
    },
    {
      name: 'a default import: the index',
      filename: inPkg,
      code: `import pkg from '@fx/pkg'`,
      errors: [error('@fx/pkg')],
      output: `import pkg from '../index'`,
    },
    {
      name: 'an import for its side effects: the index',
      filename: inPkg,
      code: `import '@fx/pkg'`,
      errors: [error('@fx/pkg')],
      output: `import '../index'`,
    },
    {
      name: 'a subpath',
      filename: inPkg,
      code: `import type { Bar } from '@fx/pkg/bar'`,
      errors: [error('@fx/pkg/bar')],
      output: `import type { Bar } from '../bar'`,
    },
    {
      name: 'a re-export of names and of all',
      filename: inPkg,
      code: `export { foo } from '@fx/pkg'\nexport * from '@fx/pkg'\nexport * from '@fx/pkg/bar'`,
      errors: [error('@fx/pkg'), error('@fx/pkg'), error('@fx/pkg/bar')],
      output: `export { foo } from '../foo'\nexport * from '../index'\nexport * from '../bar'`,
    },
    {
      name: 'import(), require() and import x = require()',
      filename: inPkg,
      code: `await import('@fx/pkg/foo')\nrequire('@fx/pkg/foo')\nimport x = require('@fx/pkg/foo')`,
      errors: [error('@fx/pkg/foo'), error('@fx/pkg/foo'), error('@fx/pkg/foo')],
      output: `await import('../foo')\nrequire('../foo')\nimport x = require('../foo')`,
    },
    {
      name: 'a package.json without a name between the file and its package',
      filename: path.join(root, 'pkg/src/nameless/user.ts'),
      code: `import { foo } from '@fx/pkg'`,
      errors: [error('@fx/pkg')],
      output: `import { foo } from '../foo'`,
    },
    {
      name: 'a package.json that is JSON but no object between the file and its package',
      filename: path.join(root, 'pkg/src/scalar/user.ts'),
      code: `import { foo } from '@fx/pkg'`,
      errors: [error('@fx/pkg')],
      output: `import { foo } from '../foo'`,
    },
    {
      name: 'exports that are one path: the index',
      filename: path.join(root, 'one/src/user.ts'),
      code: `import { one } from 'one'`,
      errors: [error('one')],
      output: `import { one } from './index'`,
    },
    {
      name: 'no fix: a subpath with conditions',
      filename: inPkg,
      code: `import { c } from '@fx/pkg/cond'`,
      errors: [error('@fx/pkg/cond')],
      output: null,
    },
    {
      name: 'no fix: a subpath that exports do not name',
      filename: inPkg,
      code: `import { m } from '@fx/pkg/missing'`,
      errors: [error('@fx/pkg/missing')],
      output: null,
    },
    {
      name: 'no fix: a subpath whose file is not there, as of a build',
      filename: inPkg,
      code: `import { g } from '@fx/pkg/gone'`,
      errors: [error('@fx/pkg/gone')],
      output: null,
    },
    {
      name: 'no fix: a package without exports',
      filename: path.join(root, 'app/src/main.ts'),
      code: `import { a } from 'app'`,
      errors: [error('app')],
      output: null,
    },
  ],
})

// A change of the same size made in the same tick of the file system's clock is not seen: each gets a time of its own
let time = Date.now() / 1000
const rewrite = (file: string, content: string) => {
  write(file, content)
  time += 10
  fs.utimesSync(path.join(root, file), time, time)
}

vitest.describe(cachedPackageJson.name, () => {
  const dir = path.join(root, 'cached')

  vitest.it('should give what a fresh read gives, and keep it while the file is unchanged', () => {
    write('cached/package.json', JSON.stringify({ name: 'kept', exports: './a.js' }))
    const first = cachedPackageJson(dir)
    vitest.expect(first).toEqual(readPackageJson(dir))
    vitest.expect(cachedPackageJson(dir)).toBe(first)
  })

  vitest.it('should see a rewrite of the same size, a removal and a new file', () => {
    rewrite('cached/package.json', JSON.stringify({ name: 'aaaa' }))
    vitest.expect(cachedPackageJson(dir)?.name).toBe('aaaa')
    rewrite('cached/package.json', JSON.stringify({ name: 'bbbb' }))
    vitest.expect(cachedPackageJson(dir)?.name).toBe('bbbb')
    fs.rmSync(path.join(dir, 'package.json'))
    vitest.expect(cachedPackageJson(dir)).toBeUndefined()
    write('cached/package.json', JSON.stringify({ name: 'bbbb' }))
    vitest.expect(cachedPackageJson(dir)?.name).toBe('bbbb')
  })

  vitest.it('should keep nothing of a file that is not JSON', () => {
    rewrite('cached/package.json', '{')
    const read = () => {
      return cachedPackageJson(dir)
    }
    vitest.expect(read).toThrow(SyntaxError)
    vitest.expect(read).toThrow(SyntaxError)
    rewrite('cached/package.json', JSON.stringify({ name: 'mended' }))
    vitest.expect(read()?.name).toBe('mended')
  })
})

vitest.describe('no-self-imports between two lints of one process', () => {
  const countReports = (specifier: string) => {
    const filename = path.join(root, 'late/src/user.js')
    const config: Linter.Config = {
      plugins: { bemoje: bemojePlugin },
      rules: { 'bemoje/no-self-imports': 'error' },
    }
    return new Linter({ cwd: root }).verify(`import '${specifier}'`, [config], { filename }).length
  }

  vitest.it('should see a package.json that appears, changes and goes away', () => {
    vitest.expect(countReports('@fx/late')).toBe(0)
    write('late/package.json', JSON.stringify({ name: '@fx/late' }))
    vitest.expect(countReports('@fx/late')).toBe(1)
    write('late/package.json', JSON.stringify({ name: '@fx/renamed' }))
    vitest.expect(countReports('@fx/late')).toBe(0)
    vitest.expect(countReports('@fx/renamed')).toBe(1)
    fs.rmSync(path.join(root, 'late/package.json'))
    vitest.expect(countReports('@fx/renamed')).toBe(0)
  })
})
