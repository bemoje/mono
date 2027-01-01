import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { noRemovalWithoutWaiting } from '../src/noRemovalWithoutWaiting'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const FS = "import fs from 'fs-extra'\n"

const removal = (name: string) => {
  return { messageId: 'removal', data: { name } } as const
}

new RuleTester().run('no-removal-without-waiting', noRemovalWithoutWaiting, {
  valid: [
    {
      name: 'a removal that cannot take a directory',
      code: `${FS}fs.rmSync(a)\nfs.rmSync(a, { force: true })\nfs.rm(a, () => {})\nfs.rm(a, { recursive: false })\nfs.unlinkSync(a)`,
    },
    {
      name: 'a function of the same name that is not of fs',
      code: "import { remove } from './list'\nimport os from 'node:os'\nremove(a)\nos.rm(a, { recursive: true })\nlist.remove(a)",
    },
    { name: 'one that is not called, as of a mock', code: `${FS}expect(fs.remove).not.toHaveBeenCalled()` },
  ],
  invalid: [
    {
      name: 'a recursive removal, and one whose options may be recursive',
      code: `${FS}fs.rmSync(a, { recursive: true, force: true })\nawait fs.promises.rm(a, { recursive: on })\nfs.rm(a, options)\nfs.rmSync(a, { ...options })`,
      errors: [removal('rmSync'), removal('rm'), removal('rm'), removal('rmSync')],
    },
    {
      name: 'the removal of fs-extra, which takes a directory too',
      code: `${FS}await fs.remove(a)\nfs.removeSync(a)`,
      errors: [removal('remove'), removal('removeSync')],
    },
    {
      name: 'the removal of a directory, recursive or not',
      code: `${FS}fs.rmdirSync(a)\nawait fs.promises.rmdir(a, { recursive: false })\nfs.rmdir(a, () => {})`,
      errors: [removal('rmdirSync'), removal('rmdir'), removal('rmdir')],
    },
    {
      name: 'the emptying of a directory by fs-extra',
      code: `${FS}await fs.emptyDir(a)\nfs.emptyDirSync(a)\nfs.emptydirSync(a)`,
      errors: [removal('emptyDir'), removal('emptyDirSync'), removal('emptydirSync')],
    },
    {
      name: 'by whatever the file calls it',
      code: [
        "import { rm as gone } from 'node:fs/promises'",
        "import * as fsp from 'fs/promises'",
        "import { promises } from 'node:fs'",
        'gone(a, { recursive: true })',
        'fsp.rm(a, { recursive: true })',
        'promises.rm(a, { recursive: true })',
      ].join('\n'),
      errors: [removal('rm'), removal('rm'), removal('rm')],
    },
  ],
})
