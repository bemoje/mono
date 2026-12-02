import type { Granularity } from '../task/Task'
import type { ImportGraph } from '../files/ImportGraph'
import type { TaskFilesNow } from '../files/TaskFileHashes'
import type { TaskRecordEntry } from '../record/TaskRecord'
import assert from 'node:assert'
import { decideTask } from './decideTask'
import { defineTask } from '../task/defineTask'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import upath from 'upath'

const root = upath.resolve('/repo')
const run = () => {}
const taskOf = (granularity: Granularity = 'whole') =>
  defineTask({
    name: 't',
    run,
    inputFiles: ['src/**'],
    configFiles: ['config'],
    outputFiles: ['out/**'],
    granularity,
  })
const filesOf = (
  input: Record<string, string>,
  config: Record<string, string> = { config: 'c' },
  output: Record<string, string> = {},
  imported?: Record<string, string>
): TaskFilesNow => ({
  inputFileHashes: input,
  configFileHashes: config,
  outputFileHashes: output,
  ...(imported ? { importedFileHashes: imported } : {}),
})
const entryOf = (files: TaskFilesNow): TaskRecordEntry => ({
  passedAtMs: 1,
  inputFileHashes: { ...files.inputFileHashes, ...files.importedFileHashes },
  configFileHashes: files.configFileHashes,
  outputFileHashes: files.outputFileHashes,
})

/** The files of the last pass: a, b and c, a config and an output. */
const PASSED = filesOf({ 'src/a': 'a', 'src/b': 'b', 'src/c': 'c' }, { config: 'c' }, { 'out/x': 'x' })

const decide = (options: {
  granularity?: Granularity
  now: TaskFilesNow
  entry?: TaskRecordEntry | undefined
  selection?: string[]
  isForced?: boolean
  isTeardown?: boolean
  importGraph?: ImportGraph
  isOnDisk?: (file: string) => boolean
}) =>
  decideTask({
    task: taskOf(options.granularity),
    entry: 'entry' in options ? options.entry : entryOf(PASSED),
    files: options.now,
    selection: options.selection ?? [],
    root,
    isForced: options.isForced ?? false,
    isTeardown: options.isTeardown ?? false,
    ...(options.importGraph ? { importGraph: options.importGraph } : {}),
    ...(options.isOnDisk ? { isOnDisk: options.isOnDisk } : {}),
  })

describe(decideTask.name, () => {
  it('examples', () => {
    expect(() => {
      const lint = defineTask({ name: 'lint', run, inputFiles: ['src/**'], granularity: 'file' })
      const entry = entryOf(filesOf({ 'src/a.ts': 'a', 'src/b.ts': 'b' }, {}))
      const decision = decideTask({
        task: lint,
        entry,
        files: filesOf({ 'src/a.ts': 'a', 'src/b.ts': 'B', 'src/c.ts': 'c' }, {}),
        selection: [],
        root,
        isForced: false,
      })
      assert.deepStrictEqual(decision, {
        kind: 'run',
        reason: '2 files changed',
        scope: 'changed',
        files: ['src/b.ts', 'src/c.ts'],
        isEverything: false,
        changedFiles: ['src/b.ts', 'src/c.ts'],
        removedFiles: [],
      })
    }).not.toThrow()
  })

  describe('1. a group', () => {
    it('should have nothing to do', () => {
      const group = defineTask({ name: 'g', dependsOn: [taskOf()] })
      expect(
        decideTask({ task: group, entry: undefined, files: filesOf({}), selection: [], root, isForced: true })
      ).toEqual({ kind: 'group', reason: 'a group: it passes when what it depends on passed' })
    })
  })

  describe('a teardown', () => {
    it('should run on all its files, whatever the record and the selection say', () => {
      expect(decide({ granularity: 'file', now: PASSED, selection: ['other/**'], isTeardown: true })).toEqual({
        kind: 'run',
        reason: 'a teardown: never skipped',
        scope: 'everything',
        files: ['src/a', 'src/b', 'src/c'],
        isEverything: true,
        changedFiles: [],
        removedFiles: [],
      })
    })
  })

  describe('2. no input files declared', () => {
    it('should run, everything, also when forced and with a record entry', () => {
      const task = defineTask({ name: 't', run, configFiles: ['config'] })
      const files = filesOf({})
      expect(
        decideTask({ task, entry: entryOf(files), files, selection: ['src/**'], root, isForced: true })
      ).toEqual({
        kind: 'run',
        reason: 'it declares no input files',
        scope: 'everything',
        files: [],
        isEverything: true,
        changedFiles: [],
        removedFiles: [],
      })
    })
  })

  describe('3. forced', () => {
    it('should run everything', () => {
      expect(decide({ now: PASSED, isForced: true })).toEqual({
        kind: 'run',
        reason: 'forced',
        scope: 'everything',
        files: ['src/a', 'src/b', 'src/c'],
        isEverything: true,
        changedFiles: [],
        removedFiles: [],
      })
    })
  })

  describe('4. no record entry', () => {
    it('should run everything, with all it reads changed', () => {
      expect(decide({ now: PASSED, entry: undefined })).toEqual({
        kind: 'run',
        reason: 'no pass recorded',
        scope: 'everything',
        files: ['src/a', 'src/b', 'src/c'],
        isEverything: true,
        changedFiles: ['src/a', 'src/b', 'src/c'],
        removedFiles: [],
      })
    })
  })

  describe('5. a config file changed, new or gone', () => {
    it.each([
      [{ config: 'C' }, 'config file config changed'],
      [{ 'config': 'c', 'config.local': 'l' }, 'config file config.local is new'],
      [{}, 'config file config is gone'],
    ])('should run everything when the config files are %j', (config, reason) => {
      expect(decide({ granularity: 'file', now: { ...PASSED, configFileHashes: config } })).toMatchObject({
        kind: 'run',
        reason,
        scope: 'everything',
        files: ['src/a', 'src/b', 'src/c'],
        isEverything: true,
      })
    })

    it('should name the first file, sorted', () => {
      const entry = entryOf({ ...PASSED, configFileHashes: { b: '1', c: '1' } })
      expect(decide({ entry, now: { ...PASSED, configFileHashes: { a: '1', b: '2' } } }).reason).toBe(
        'config file a is new'
      )
    })
  })

  describe('6. a recorded output file that is not also an input changed or is gone', () => {
    it.each([
      [{ 'out/x': 'X' }, 'output file out/x changed'],
      [{}, 'output file out/x is gone'],
    ])('should run everything when the output files are %j', (output, reason) => {
      expect(decide({ granularity: 'file', now: { ...PASSED, outputFileHashes: output } })).toMatchObject({
        kind: 'run',
        reason,
        scope: 'everything',
      })
    })

    it('should not count a new output file', () => {
      const now = { ...PASSED, outputFileHashes: { 'out/x': 'x', 'out/y': 'y' } }
      expect(decide({ now })).toEqual({ kind: 'skip', reason: 'nothing it reads changed', removedFiles: [] })
    })

    it('should leave an output file that is also an input to the input files', () => {
      // A task that edits in place: src/a is an input and an output
      const entry = entryOf({ ...PASSED, outputFileHashes: { 'src/a': 'a' } })
      const now = { ...PASSED, inputFileHashes: { ...PASSED.inputFileHashes, 'src/a': 'A' }, outputFileHashes: {} }
      expect(decide({ granularity: 'file', entry, now })).toMatchObject({ scope: 'changed', files: ['src/a'] })
      // Also when it is gone: it was an input of the last pass
      const gone = filesOf({ 'src/b': 'b', 'src/c': 'c' }, { config: 'c' }, {})
      expect(decide({ granularity: 'file', entry, now: gone })).toMatchObject({
        kind: 'skip',
        removedFiles: ['src/a'],
      })
    })
  })

  describe('7. the changed and removed input files', () => {
    it('should skip when none changed and none is gone', () => {
      expect(decide({ now: PASSED })).toEqual({
        kind: 'skip',
        reason: 'nothing it reads changed',
        removedFiles: [],
      })
    })

    describe("'whole'", () => {
      it('should run everything, naming a changed file', () => {
        const now = filesOf(
          { 'src/a': 'a', 'src/b': 'B', 'src/c': 'c', 'src/d': 'd' },
          { config: 'c' },
          PASSED.outputFileHashes
        )
        expect(decide({ now })).toEqual({
          kind: 'run',
          reason: 'src/b and 1 more changed',
          scope: 'everything',
          files: ['src/a', 'src/b', 'src/c', 'src/d'],
          isEverything: true,
          changedFiles: ['src/b', 'src/d'],
          removedFiles: [],
        })
        const one = { ...now, inputFileHashes: { ...PASSED.inputFileHashes, 'src/c': 'C' } }
        expect(decide({ now: one }).reason).toBe('src/c changed')
      })

      it('should run everything when a file is gone, naming it', () => {
        const now = filesOf({ 'src/b': 'b' }, { config: 'c' }, PASSED.outputFileHashes)
        expect(decide({ now })).toEqual({
          kind: 'run',
          reason: 'src/a and 1 more are gone',
          scope: 'everything',
          files: ['src/b'],
          isEverything: true,
          changedFiles: [],
          removedFiles: ['src/a', 'src/c'],
        })
        const one = { ...now, inputFileHashes: { 'src/a': 'a', 'src/b': 'b' } }
        expect(decide({ now: one }).reason).toBe('src/c is gone')
      })

      it('should count only the changes within the selection, and still run on all files', () => {
        const now = filesOf({ 'src/a': 'A', 'src/b': 'b', 'src/c': 'C' }, { config: 'c' }, PASSED.outputFileHashes)
        expect(decide({ now, selection: ['src/b'] })).toEqual({
          kind: 'skip',
          reason: 'nothing it reads changed',
          removedFiles: [],
        })
        expect(decide({ now, selection: ['src/c'] })).toEqual({
          kind: 'run',
          reason: 'src/c changed',
          scope: 'everything',
          files: ['src/a', 'src/b', 'src/c'],
          isEverything: true,
          changedFiles: ['src/c'],
          removedFiles: [],
        })
      })
    })

    describe("'file'", () => {
      it('should run on the changed files, and tell the removed ones', () => {
        const now = filesOf({ 'src/a': 'A', 'src/c': 'c' }, { config: 'c' }, PASSED.outputFileHashes)
        expect(decide({ granularity: 'file', now })).toEqual({
          kind: 'run',
          reason: '1 file changed, 1 removed',
          scope: 'changed',
          files: ['src/a'],
          isEverything: false,
          changedFiles: ['src/a'],
          removedFiles: ['src/b'],
        })
      })

      it('should say isEverything when every input file changed', () => {
        const now = filesOf({ 'src/a': 'A', 'src/b': 'B', 'src/c': 'C' }, { config: 'c' }, PASSED.outputFileHashes)
        expect(decide({ granularity: 'file', now })).toMatchObject({
          reason: '3 files changed',
          scope: 'changed',
          isEverything: true,
        })
      })

      it('should have nothing to run when files were only removed: the entry just loses them', () => {
        const now = filesOf({ 'src/a': 'a' }, { config: 'c' }, PASSED.outputFileHashes)
        expect(decide({ granularity: 'file', now })).toEqual({
          kind: 'skip',
          reason: 'nothing to run: 2 files removed',
          removedFiles: ['src/b', 'src/c'],
        })
      })

      it('should count only the changes and removals within the selection', () => {
        const now = filesOf({ 'src/a': 'A', 'src/b': 'B' }, { config: 'c' }, PASSED.outputFileHashes)
        expect(decide({ granularity: 'file', now, selection: ['src/b', 'src/c'] })).toEqual({
          kind: 'run',
          reason: '1 file changed, 1 removed',
          scope: 'changed',
          files: ['src/b'],
          isEverything: false,
          changedFiles: ['src/b'],
          removedFiles: ['src/c'],
        })
      })

      it('should sort the changed files', () => {
        const now = filesOf({ 'src/b': 'B', '10': 'x', 'src/a': 'A' }, { config: 'c' }, PASSED.outputFileHashes)
        expect(decide({ granularity: 'file', now })).toMatchObject({ files: ['10', 'src/a', 'src/b'] })
      })

      it('should not follow imports, also when given a graph', () => {
        const now = filesOf({ 'src/a': 'a', 'src/b': 'b', 'src/c': 'C' }, { config: 'c' }, PASSED.outputFileHashes)
        const importGraph = new Map([['src/a', ['src/c']]])
        expect(decide({ granularity: 'file', now, importGraph })).toMatchObject({ files: ['src/c'] })
      })
    })

    describe("'related' without an import graph", () => {
      it('should be as a whole task: everything, not narrowed', () => {
        const now = filesOf({ 'src/a': 'A', 'src/b': 'b', 'src/c': 'c' }, { config: 'c' }, PASSED.outputFileHashes)
        expect(decide({ granularity: 'related', now })).toEqual({
          kind: 'run',
          reason: 'src/a changed',
          scope: 'everything',
          files: ['src/a', 'src/b', 'src/c'],
          isEverything: true,
          changedFiles: ['src/a'],
          removedFiles: [],
        })
        expect(decide({ granularity: 'related', now, isForced: true, selection: ['src/b'] })).toMatchObject({
          files: ['src/a', 'src/b', 'src/c'],
        })
      })
    })

    describe("'related' with an import graph", () => {
      // src/a imports lib/x; src/b imports lib/y, which imports lib/w, which imports lib/y; src/c imports nothing
      const importGraph: ImportGraph = new Map([
        ['src/a', ['lib/x']],
        ['src/b', ['lib/y']],
        ['lib/y', ['lib/w']],
        ['lib/w', ['lib/y']],
      ])
      const INPUT = { 'src/a': 'a', 'src/b': 'b', 'src/c': 'c' }
      const IMPORTED = { 'lib/x': 'x', 'lib/y': 'y', 'lib/w': 'w' }
      const READ = filesOf(INPUT, { config: 'c' }, {}, IMPORTED)
      const decideRelated = (
        input: Record<string, string>,
        imported: Record<string, string>,
        selection: string[] = []
      ) =>
        decide({
          granularity: 'related',
          entry: entryOf(READ),
          now: filesOf({ ...INPUT, ...input }, { config: 'c' }, {}, imported),
          selection,
          importGraph,
        })

      it('should skip when nothing it reads changed', () => {
        expect(decideRelated({}, IMPORTED)).toEqual({
          kind: 'skip',
          reason: 'nothing it reads changed',
          removedFiles: [],
        })
      })

      it('should run on the input files that a changed imported file affects', () => {
        expect(decideRelated({}, { ...IMPORTED, 'lib/x': 'X' })).toEqual({
          kind: 'run',
          reason: '1 file affected by 1 changed file',
          scope: 'changed',
          files: ['src/a'],
          isEverything: false,
          changedFiles: ['lib/x'],
          removedFiles: [],
        })
      })

      it('should follow imports through others and around cycles', () => {
        expect(decideRelated({ 'src/c': 'C' }, { ...IMPORTED, 'lib/w': 'W' })).toMatchObject({
          reason: '2 files affected by 2 changed files',
          files: ['src/b', 'src/c'],
          changedFiles: ['lib/w', 'src/c'],
        })
      })

      it('should count a file it newly reads as changed', () => {
        const { 'lib/w': _new, ...before } = IMPORTED
        expect(
          decide({
            granularity: 'related',
            entry: entryOf(filesOf(INPUT, { config: 'c' }, {}, before)),
            now: READ,
            importGraph,
          })
        ).toMatchObject({ changedFiles: ['lib/w'], files: ['src/b'] })
      })

      it('should skip changes that affect none of its input files', () => {
        // Only when the graph and the files disagree: what it reads is what its input files import
        expect(decideRelated({}, { ...IMPORTED, 'lib/v': 'v' })).toEqual({
          kind: 'skip',
          reason: 'the changed files affect none of its input files',
          removedFiles: [],
        })
      })

      it('should say isEverything when every input file is affected', () => {
        expect(decideRelated({ 'src/a': 'A', 'src/b': 'B', 'src/c': 'C' }, IMPORTED)).toMatchObject({
          isEverything: true,
        })
      })

      it('should work on the affected files within the selection, from changes outside it', () => {
        expect(decideRelated({}, { ...IMPORTED, 'lib/w': 'W' }, ['src/b'])).toMatchObject({
          kind: 'run',
          files: ['src/b'],
          changedFiles: ['lib/w'],
        })
        expect(decideRelated({}, { ...IMPORTED, 'lib/w': 'W' }, ['src/a'])).toEqual({
          kind: 'skip',
          reason: 'none of the affected files is in the selection',
          removedFiles: [],
        })
      })

      it('should let a file that is no longer imported but still there just leave: the importer changed', () => {
        const { 'lib/x': _dropped, ...rest } = IMPORTED
        const now = filesOf({ ...INPUT, 'src/a': 'A' }, { config: 'c' }, {}, rest)
        const isOnDisk = (file: string) => file === 'lib/x'
        expect(decide({ granularity: 'related', entry: entryOf(READ), now, importGraph, isOnDisk })).toMatchObject(
          { kind: 'run', scope: 'changed', files: ['src/a'], changedFiles: ['src/a'], removedFiles: [] }
        )
        expect(
          decide({
            granularity: 'related',
            entry: entryOf(READ),
            now: filesOf(INPUT, {}, {}, rest),
            importGraph,
            isOnDisk,
          })
        ).toMatchObject({ kind: 'run', reason: 'config file config is gone', removedFiles: [] })
      })

      it('should run everything when a file it read is gone from disk', () => {
        const { 'lib/x': _gone, ...rest } = IMPORTED
        expect(decideRelated({}, rest, ['src/b', 'src/c'])).toEqual({
          kind: 'run',
          reason: 'lib/x is gone',
          scope: 'everything',
          files: ['src/b', 'src/c'],
          isEverything: false,
          changedFiles: [],
          removedFiles: ['lib/x'],
        })
      })
    })
  })

  describe('everything, narrowed by a selection', () => {
    it('should run a task that can be narrowed on its files within the selection', () => {
      expect(decide({ granularity: 'file', now: PASSED, isForced: true, selection: ['src/a', 'src/c'] })).toEqual({
        kind: 'run',
        reason: 'forced',
        scope: 'everything',
        files: ['src/a', 'src/c'],
        isEverything: false,
        changedFiles: [],
        removedFiles: [],
      })
    })

    it('should tell the removed files within the selection', () => {
      const now = { ...PASSED, inputFileHashes: { 'src/a': 'a' }, configFileHashes: {} }
      expect(decide({ granularity: 'file', now, selection: ['src/a', 'src/b'] })).toMatchObject({
        scope: 'everything',
        files: ['src/a'],
        removedFiles: ['src/b'],
      })
    })

    it('should not narrow a whole task, and tell all its removed files', () => {
      const now = { ...PASSED, inputFileHashes: { 'src/a': 'a' }, configFileHashes: {} }
      expect(decide({ now, selection: ['src/a'] })).toMatchObject({
        scope: 'everything',
        files: ['src/a'],
        isEverything: true,
        removedFiles: ['src/b', 'src/c'],
      })
    })

    it('should skip a task that can be narrowed when none of its input files is in the selection', () => {
      expect(decide({ granularity: 'file', now: PASSED, entry: undefined, selection: ['other/**'] })).toEqual({
        kind: 'skip',
        reason: 'none of its input files is in the selection',
        removedFiles: [],
      })
    })

    it('should run a task that has no input files now, without a selection, on nothing: everything', () => {
      expect(decide({ granularity: 'file', now: filesOf({}), entry: undefined })).toEqual({
        kind: 'run',
        reason: 'no pass recorded',
        scope: 'everything',
        files: [],
        isEverything: true,
        changedFiles: [],
        removedFiles: [],
      })
    })
  })

  it('should take paths that are also names of an object as any other', () => {
    const entry = entryOf(filesOf({ constructor: 'x' }, {}, {}))
    expect(
      decide({ granularity: 'file', entry, now: filesOf({ toString: 'y', constructor: 'x' }, {}) })
    ).toMatchObject({ files: ['toString'] })
  })
})
