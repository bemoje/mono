import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { defineTask } from '../defineTask'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { hashFile } from '../hashFile'
import { hashTaskFiles } from '../hashTaskFiles'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(hashTaskFiles.name, () => {
  let root: string
  const write = (file: string, content: string) => {
    return fs.outputFileSync(upath.join(root, file), content)
  }
  const hashOf = (file: string) => {
    return hashFile(upath.join(root, file))
  }

  beforeEach(() => {
    root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'hash-task-files-')))
    write('src/a.ts', 'a')
    write('src/b.ts', 'b')
    write('node_modules/x/c.ts', 'c')
    write('config.json', '{}')
    write('dist/a.js', 'A')
  })
  afterEach(() => {
    fs.removeSync(root)
  })

  it('should hash the input, config and output files of a task', async () => {
    const task = defineTask({
      name: 'build',
      run() {},
      inputFiles: ['**/*.ts'],
      configFiles: ['config.json', 'missing.json'],
      outputFiles: ['dist/**'],
    })
    expect(await hashTaskFiles(task, { root })).toEqual({
      inputFileHashes: { 'src/a.ts': await hashOf('src/a.ts'), 'src/b.ts': await hashOf('src/b.ts') },
      configFileHashes: { 'config.json': await hashOf('config.json') },
      outputFileHashes: { 'dist/a.js': await hashOf('dist/a.js') },
      importedFileHashes: {},
    })
  })

  it('should hash the output files of fixable as output files too, each once', async () => {
    const task = defineTask({
      name: 'lint',
      run() {},
      outputFiles: ['dist/**', 'src/b.ts'],
      fixable: {
        outputFiles: () => {
          return ['src/**', '!src/b.ts']
        },
      },
    })
    expect(Object.keys((await hashTaskFiles(task, { root })).outputFileHashes)).toEqual([
      'dist/a.js',
      'src/a.ts',
      'src/b.ts',
    ])
    const bad = defineTask({
      name: 'a',
      run() {},
      fixable: {
        outputFiles: () => {
          return 'x' as never
        },
      },
    })
    await expect(hashTaskFiles(bad, { root })).rejects.toThrow(
      'The fixable.outputFiles of a must be a list of globs'
    )
  })

  describe("the imports of a 'related' task", () => {
    beforeEach(() => {
      write('lib/x.ts', 'x')
      write('lib/y.ts', 'y')
      write('lib/z.ts', 'z')
    })
    const importGraph = new Map([
      ['src/a.ts', ['lib/x.ts', 'src/b.ts']],
      ['lib/x.ts', ['lib/y.ts', 'lib/gone.ts']],
      ['lib/y.ts', ['lib/x.ts']],
      ['lib/z.ts', ['src/a.ts']],
    ])

    it('should hash every file its input files import, through others and in cycles, that is not an input file', async () => {
      const test = defineTask({ name: 'test', run() {}, inputFiles: ['src/**'], granularity: 'related' })
      expect((await hashTaskFiles(test, { root, importGraph })).importedFileHashes).toEqual({
        'lib/x.ts': await hashOf('lib/x.ts'),
        'lib/y.ts': await hashOf('lib/y.ts'),
      })
    })

    it("should not follow imports for a task that is not 'related', or without a graph", async () => {
      const lint = defineTask({ name: 'lint', run() {}, inputFiles: ['src/**'], granularity: 'file' })
      expect((await hashTaskFiles(lint, { root, importGraph })).importedFileHashes).toEqual({})
      const test = defineTask({ name: 'test', run() {}, inputFiles: ['src/**'], granularity: 'related' })
      expect((await hashTaskFiles(test, { root })).importedFileHashes).toEqual({})
    })

    it('should hash every file its config files import, for a task of any granularity, but its own files', async () => {
      write('eslint.config.ts', 'config')
      const graph = new Map([...importGraph, ['eslint.config.ts', ['lib/z.ts', 'src/b.ts']]])
      const lint = defineTask({
        name: 'lint',
        run() {},
        inputFiles: ['src/b.ts'],
        configFiles: ['eslint.config.ts'],
        granularity: 'file',
      })
      expect((await hashTaskFiles(lint, { root, importGraph: graph })).importedFileHashes).toEqual({
        'lib/x.ts': await hashOf('lib/x.ts'),
        'lib/y.ts': await hashOf('lib/y.ts'),
        'lib/z.ts': await hashOf('lib/z.ts'),
        'src/a.ts': await hashOf('src/a.ts'),
      })
    })

    it('should give an error other than a missing file as it is', async () => {
      fs.mkdirSync(upath.join(root, 'lib/dir.ts'))
      const test = defineTask({ name: 'test', run() {}, inputFiles: ['src/a.ts'], granularity: 'related' })
      await expect(
        hashTaskFiles(test, { root, importGraph: new Map([['src/a.ts', ['lib/dir.ts']]]) })
      ).rejects.toThrow('EISDIR')
    })
  })

  it('should give no hashes for what a task does not declare', async () => {
    expect(await hashTaskFiles(defineTask({ name: 'a', run() {} }), { root })).toEqual({
      inputFileHashes: {},
      configFileHashes: {},
      outputFileHashes: {},
      importedFileHashes: {},
    })
  })

  it('should call a function of globs with the root, and use the ignore list of the run', async () => {
    const scopes: unknown[] = []
    const task = defineTask({
      name: 'a',
      run() {},
      inputFiles: (scope) => {
        scopes.push(scope)
        return ['**/*.ts']
      },
    })
    const { inputFileHashes } = await hashTaskFiles(task, { root, ignore: ['src/**'] })
    expect(scopes).toEqual([{ root }])
    expect(Object.keys(inputFileHashes)).toEqual(['node_modules/x/c.ts'])
  })

  it('should refuse a function of globs that does not give a list of strings', async () => {
    const task = defineTask({
      name: 'a',
      run() {},
      configFiles: () => {
        return 'x' as never
      },
    })
    await expect(hashTaskFiles(task, { root })).rejects.toThrow(
      'The configFiles of a must be a list of globs, got x'
    )
  })

  it('should hash a file once for all the tasks given the same cache', async () => {
    const hashCache = new Map<string, Promise<string | undefined>>()
    const a = defineTask({ name: 'a', run() {}, inputFiles: ['src/a.ts'] })
    const before = await hashTaskFiles(a, { root, hashCache })
    write('src/a.ts', 'changed')
    expect(await hashTaskFiles(a, { root, hashCache })).toEqual(before)
    expect(await hashTaskFiles(a, { root })).not.toEqual(before)
    expect([...hashCache.keys()]).toEqual([upath.join(root, 'src/a.ts')])
  })
})
