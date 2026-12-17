import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findTodoTests } from '../commands/todo_tests'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { it } from 'vitest'
import os from 'node:os'
import { todoTestsAction } from '../commands/todo_tests'
import { todoTestsOf } from '../commands/todo_tests'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})
vi.mock('../lib/repoGlobs', () => {
  return { loadRepoGlobs: vi.fn() }
})

describe(todoTestsOf.name, () => {
  it('should find it.todo, test.todo, describe.todo and it.concurrent.todo with their line and name', () => {
    const text = [
      "it.todo('a')",
      'test.todo(`b`)',
      "describe.todo('c')",
      '',
      "it.concurrent.todo('d')",
      'it.todo(name)',
      'it.todo()',
    ].join('\n')
    expect(todoTestsOf('x.test.ts', text)).toEqual([
      { filepath: 'x.test.ts', line: 1, name: 'a' },
      { filepath: 'x.test.ts', line: 2, name: 'b' },
      { filepath: 'x.test.ts', line: 3, name: 'c' },
      { filepath: 'x.test.ts', line: 5, name: 'd' },
      { filepath: 'x.test.ts', line: 6, name: 'name' },
      { filepath: 'x.test.ts', line: 7, name: '' },
    ])
  })

  it('should find none in a string, a template or a comment, of another object, or of it.skip', () => {
    const text = [
      'const a = "it.todo(\'x\')"',
      "const b = `it.todo('x')`",
      "// it.todo('x')",
      "/* test.todo('x') */",
      "other.todo('x')",
      "it.skip('x', () => {})",
      "it('x', () => {})",
    ].join('\n')
    expect(todoTestsOf('x.test.ts', text)).toEqual([])
  })
})

describe(findTodoTests.name, () => {
  it('should pass with no todo or no file, and else print each todo and fail with how many', async () => {
    const dir = fs.mkdtempSync(upath.join(os.tmpdir(), 'find-todo-tests-'))
    try {
      fs.outputFileSync(upath.join(dir, 'clean.test.ts'), "it('x', () => {})")
      fs.outputFileSync(upath.join(dir, 'a.test.ts'), "it.todo('one')\nit.todo('two')")
      fs.outputFileSync(upath.join(dir, 'b.test.ts'), "test.todo('three')")
      const log = { error: vi.fn() } as unknown as ConsoleLike

      await expect(findTodoTests(['clean.test.ts', 'gone.test.ts'], log, dir)).resolves.toBeUndefined()
      expect(log.error).not.toHaveBeenCalled()

      const failure = findTodoTests(['clean.test.ts', 'a.test.ts', 'b.test.ts'], log, dir)
      await expect(failure).rejects.toBeInstanceOf(CheckFailedError)
      await expect(failure).rejects.toThrow('3 test(s) are it.todo')
      expect(log.error).toHaveBeenCalledWith('a.test.ts:1: one')
      expect(log.error).toHaveBeenCalledWith('a.test.ts:2: two')
      expect(log.error).toHaveBeenCalledWith('b.test.ts:1: three')
    } finally {
      fs.removeSync(dir)
    }
  })
})

describe(todoTestsAction.name, () => {
  it('should look for it.todo in every test file of the repo globs, and in no other file', async () => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'todo-tests-action-')))
    try {
      fs.outputFileSync(upath.join(root, 'libs/a/src/tests/a.test.ts'), "it.todo('one')")
      fs.outputFileSync(upath.join(root, 'libs/a/src/tests/b.test.ts'), "it('two', () => {})")
      fs.outputFileSync(upath.join(root, 'libs/a/src/notatest.ts'), "it.todo('three')")
      vi.mocked(getRepoRootDirpath).mockReturnValue(root)
      vi.mocked(loadRepoGlobs).mockResolvedValue({ tests: { files: ['libs/**/*.test.ts'] } } as never)
      const logger = { error: vi.fn() } as unknown as ConsoleLike
      const failure = todoTestsAction({ logger })
      await expect(failure).rejects.toBeInstanceOf(CheckFailedError)
      await expect(failure).rejects.toThrow('1 test(s) are it.todo')
      expect(logger.error).toHaveBeenCalledTimes(1)
      expect(logger.error).toHaveBeenCalledWith('libs/a/src/tests/a.test.ts:1: one')
      fs.removeSync(upath.join(root, 'libs/a/src/tests/a.test.ts'))
      await expect(todoTestsAction({ logger })).resolves.toBeUndefined()
    } finally {
      fs.removeSync(root)
    }
  })
})
