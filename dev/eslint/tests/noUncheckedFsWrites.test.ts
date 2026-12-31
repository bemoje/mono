import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { noUncheckedFsWrites } from '../src/noUncheckedFsWrites'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const OPTIONS: Readonly<[{ write: string[]; remove: string[] }]> = [{ write: ['writable'], remove: ['removable'] }]
const FS = "import fs from 'fs-extra'\n"

const unchecked = (name: string, checks = 'writable or removable or mkdtemp') => {
  return { messageId: 'unchecked-path', data: { name, checks } } as const
}
const uncheckedRemoval = (name: string) => {
  return unchecked(name, 'removable or mkdtemp')
}
const handedOn = (name: string) => {
  return { messageId: 'handed-on', data: { name, checks: 'removable or mkdtemp' } } as const
}

new RuleTester().run('no-unchecked-fs-writes', noUncheckedFsWrites, {
  valid: [
    {
      name: 'a path that comes straight from a function of the options',
      code: `${FS}fs.writeFile(writable(a), b)\nfs.rmSync(removable(a), { force: true })`,
      options: OPTIONS,
    },
    {
      name: 'a write to a path that may be removed',
      code: `${FS}fs.writeFile(removable(a), b)`,
      options: OPTIONS,
    },
    { name: 'a function that is a member', code: `${FS}fs.writeFile(paths.writable(a), b)`, options: OPTIONS },
    {
      name: 'a const above with the path, also through another',
      code: `${FS}const a = writable(x)\nconst b = a\nfunction f() { fs.outputJson(b, {}) }`,
      options: OPTIONS,
    },
    {
      name: 'only the path that is written, of a call with two',
      code: `${FS}fs.copyFile(a, writable(b))\nfs.symlink(a, writable(b))`,
      options: OPTIONS,
    },
    {
      name: 'the directory that mkdtemp makes, with no options',
      code: [
        "import fs from 'node:fs'",
        'const a = await fs.promises.mkdtemp(x)',
        'await fs.promises.rm(a)',
        'const b = fs.mkdtempSync(x)',
        'fs.rmSync(b)',
      ].join('\n'),
    },
    { name: 'a call that reads', code: `${FS}fs.readFile(a)\nfs.open(a)\nfs.open(a, 'r')\nfs.constructor(a)` },
    {
      name: 'a function of the same name that is not of fs',
      code: "import { remove } from './list'\nimport os from 'node:os'\nremove(a)\nos.rm(a)\nmap.remove(a)\nfs.rm(a)",
    },
    { name: 'an inner name that hides the import', code: `${FS}function f(fs) { fs.remove(a) }` },
    {
      name: 'the type of a function',
      code: "import { rm } from 'node:fs'\nimport type fs from 'fs'\ntype A = typeof rm\ntype B = typeof fs.rm",
    },
    {
      name: 'what is not followed: a computed name, and the module handed on',
      code: `${FS}fs[name](a)\nrun(fs)\nconst { [rm]: a, readFile, ...rest } = fs\nconst copy = fs`,
    },
  ],

  invalid: [
    {
      name: 'a path from anywhere else',
      code: [
        `${FS}fs.writeFile(a, b)`,
        "fs.writeFile('a', b)",
        'fs.writeFile(join(writable(a), b), c)',
        'fs.writeFile((() => a)(), c)',
        'fs.writeFile(...a)',
        'fs.writeFile()',
      ].join('\n'),
      options: OPTIONS,
      errors: Array.from({ length: 6 }, () => {
        return unchecked('writeFile')
      }),
    },
    {
      name: 'a removal of a path that may only be written',
      code: `${FS}fs.remove(writable(a))`,
      options: OPTIONS,
      errors: [uncheckedRemoval('remove')],
    },
    {
      name: 'either path of a move',
      code: `${FS}fs.move(removable(a), b)\nfs.renameSync(a, removable(b))`,
      options: OPTIONS,
      errors: [uncheckedRemoval('move'), uncheckedRemoval('renameSync')],
    },
    {
      name: 'every way to import and call it',
      code: [
        "import a from 'fs'",
        "import * as b from 'node:fs'",
        "import { rm as c, promises as d, default as e } from 'fs'",
        "import { rm as f } from 'fs/promises'",
        "import { 'rm' as g } from 'node:fs/promises'",
        "a.rm(x); b.rm(x); c(x); d.rm(x); e.promises.rm(x); f(x); g(x); a?.rm(x); a['rm'](x)",
      ].join('\n'),
      options: OPTIONS,
      errors: Array.from({ length: 9 }, () => {
        return uncheckedRemoval('rm')
      }),
    },
    {
      name: 'a variable that is no const above with the path',
      code: [
        `${FS}let a = removable(x)`,
        'fs.rm(a)',
        'const { b } = removable(x)',
        'fs.rm(b)',
        'fs.rm(c)',
        'const c = removable(x)',
        'function f(d) { fs.rm(d) }',
        'let e; fs.rm(e)',
        'const g = g; fs.rm(g)',
        'declare const h: string; fs.rm(h)',
      ].join('\n'),
      options: OPTIONS,
      errors: Array.from({ length: 7 }, () => {
        return uncheckedRemoval('rm')
      }),
    },
    {
      name: 'a file opened to write',
      code: `${FS}fs.open(a, 'w')\nfs.openSync(a, flags)`,
      options: OPTIONS,
      errors: [unchecked('open'), unchecked('openSync')],
    },
    {
      name: 'a function that is handed on, not called',
      code: `${FS}paths.map(fs.remove)\nconst { rm: a, readFile, 'rmdir': c } = fs\nconst b = fs.unlink`,
      options: OPTIONS,
      errors: [handedOn('remove'), handedOn('rm'), handedOn('rmdir'), handedOn('unlink')],
    },
    {
      name: 'every call but of a path of mkdtemp, with no options',
      code: `${FS}fs.ensureDir(writable(a))`,
      errors: [unchecked('ensureDir', 'mkdtemp')],
    },
  ],
})

vitest.describe('no-unchecked-fs-writes: types', () => {
  vitest.it('should take the functions that check a path, and have two messages', () => {
    vitest
      .expectTypeOf<NonNullable<typeof noUncheckedFsWrites.defaultOptions>>()
      .toEqualTypeOf<[{ write?: string[]; remove?: string[] }]>()
    vitest
      .expectTypeOf<keyof typeof noUncheckedFsWrites.meta.messages>()
      .toEqualTypeOf<'handed-on' | 'unchecked-path'>()
  })
})
