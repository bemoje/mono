import { afterAll } from 'vitest'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { sortRunArguments } from '../lib/sortRunArguments'
import upath from 'upath'

describe(sortRunArguments.name, () => {
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'sort-run-arguments-')))
  afterAll(() => {
    return fs.removeSync(root)
  })
  for (const file of ['libs/string/src/a.ts', 'libs/array/src/b.ts', 'node_modules/x/index.js', 'README.md']) {
    fs.outputFileSync(upath.join(root, file), '')
  }
  const lint = defineTask({ name: 'eslint-check', run: () => {} })
  const typecheck = defineTask({ name: 'typecheck', run: () => {} })
  const prepush = defineTask({ name: 'prepush', dependsOn: [lint, typecheck] })
  const tasks = [prepush, lint, typecheck]

  it('should take a task name for a task, and any other argument for a glob of the selection, in their order', async () => {
    expect(await sortRunArguments(['prepush', 'libs/string/**', 'typecheck', 'README.md'], tasks, root)).toEqual({
      tasks: [prepush, typecheck],
      selection: ['libs/string/**', 'README.md'],
    })
  })

  it('should take a folder, a glob that names only a folder, an exclusion and a path with backslashes', async () => {
    const { selection } = await sortRunArguments(
      ['prepush', 'libs/string', 'libs/*', '!libs/array/**', String.raw`libs\array\src\b.ts`],
      tasks,
      root
    )
    expect(selection).toEqual(['libs/string', 'libs/*', '!libs/array/**', 'libs/array/src/b.ts'])
  })

  it('should name a task once when it is given twice', async () => {
    expect((await sortRunArguments(['typecheck', 'typecheck'], tasks, root)).tasks).toEqual([typecheck])
  })

  it('should refuse an argument that is neither a task nor matches a file, and name the tasks there are', async () => {
    await expect(sortRunArguments(['prepush', 'libs/nothing/**'], tasks, root)).rejects.toThrow(
      'libs/nothing/** is neither a task nor a glob that matches a file. The tasks are: prepush, eslint-check, typecheck'
    )
  })

  it('should not count a match in node_modules', async () => {
    await expect(sortRunArguments(['prepush', 'node_modules/x/index.js'], tasks, root)).rejects.toThrow(
      'is neither a task'
    )
  })

  it('should refuse when no task is named', async () => {
    await expect(sortRunArguments(['libs/string/**'], tasks, root)).rejects.toThrow(
      'Name a task to run. The tasks are: prepush, eslint-check, typecheck'
    )
    await expect(sortRunArguments([], tasks, root)).rejects.toThrow('Name a task to run.')
  })
})
