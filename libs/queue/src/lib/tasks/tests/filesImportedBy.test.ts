/**
 * The task runner's own way to find the files a file imports (tools/tasks/filesImportedBy.ts): what it follows, and
 * what it leaves (its limits).
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { followRelativeImports, directImportsOf } from '../../../../tools/tasks/filesImportedBy'

let dir = ''
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tools-tasks-graph-'))
})
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true })
})

const write = (file: string, text: string) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
  fs.writeFileSync(path.join(dir, file), text)
  return path.join(dir, file)
}

describe('the files a file imports', () => {
  it('follows static, re-exported and dynamic imports, each file once, the file itself first', () => {
    const task = write(
      'tasks/a.ts',
      "import { b } from './b'\nexport * from '../lib/c.js'\nconst d = () => import('../lib/d')\n"
    )
    write('tasks/b.ts', "import '../lib/c'\nimport fs from 'node:fs'\n")
    write('lib/c.ts', "import type { E } from './e/index.js'\n")
    write('lib/e/index.ts', '')
    write('lib/d.mts', "import x from 'vitest'\n")
    const reached = followRelativeImports()(task).map((file) => path.relative(dir, file).replace(/\\/g, '/'))
    expect(reached).toEqual(['tasks/a.ts', 'tasks/b.ts', 'lib/c.ts', 'lib/d.mts', 'lib/e/index.ts'])
  })

  it('leaves a package, a path alias and a computed path (its limits)', () => {
    const file = write(
      'x.ts',
      "import a from 'pkg'\nimport b from '@/alias'\nconst c = import(name)\nimport d from './missing'\n"
    )
    expect(directImportsOf(file, fs.readFileSync(file, 'utf8'))).toEqual([])
  })
})
