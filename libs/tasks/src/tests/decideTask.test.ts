import type { Granularity } from '../types/Granularity'
import type { ImportGraph } from '../types/ImportGraph'
import type { TaskFilesNow } from '../types/TaskFilesNow'
import type { TaskRecordEntry } from '../types/TaskRecordEntry'
import assert from 'node:assert'
import { decideTask } from '../decideTask'
import { defineTask } from '../defineTask'
import { describe } from 'vitest'
import { entryAfterPass } from '../entryAfterPass'
import { expect } from 'vitest'
import { it } from 'vitest'
import upath from 'upath'

const root = upath.resolve('/repo')
const run = () => {}
const taskOf = (granularity: Granularity = 'whole') => {
  return defineTask({
    name: 't',
    run,
    inputFiles: ['src/**'],
    configFiles: ['config'],
    outputFiles: ['out/**'],
    granularity,
  })
}
const filesOf = (
  input: Record<string, string>,
  config: Record<string, string> = { config: 'c' },
  output: Record<string, string> = {},
  imported?: Record<string, string>
): TaskFilesNow => {
  return {
    inputFileHashes: input,
    configFileHashes: config,
    outputFileHashes: output,
    ...(imported ? { importedFileHashes: imported } : {}),
  }
}
const entryOf = (files: TaskFilesNow): TaskRecordEntry => {
  return {
    passedAtMs: 1,
    inputFileHashes: { ...files.inputFileHashes, ...files.importedFileHashes },
    configFileHashes: files.configFileHashes,
    outputFileHashes: files.outputFileHashes,
  }
}

/** The files of the last pass: a, b and c, a config and an output. */
const PASSED = filesOf({ 'src/a': 'a', 'src/b': 'b', 'src/c': 'c' }, { config: 'c' }, { 'out/x': 'x' })

const decide = (options: {
  granularity?: Granularity
  now: TaskFilesNow
  entry?: TaskRecordEntry | undefined
  selection?: string[]
  isForced?: boolean
  isTeardown?: boolean
  hasToolArgs?: boolean
  importGraph?: ImportGraph
}) => {
  return decideTask({
    task: taskOf(options.granularity),
    entry: 'entry' in options ? options.entry : entryOf(PASSED),
    files: options.now,
    selection: options.selection ?? [],
    root,
    isForced: options.isForced ?? false,
    isTeardown: options.isTeardown ?? false,
    ...(options.hasToolArgs ? { hasToolArgs: true } : {}),
    ...(options.importGraph ? { importGraph: options.importGraph } : {}),
  })
}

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

  describe('3. given arguments for its tool', () => {
    it('should run everything in the selection, whatever the record says', () => {
      expect(decide({ granularity: 'file', now: PASSED, selection: ['src/a'], hasToolArgs: true })).toEqual({
        kind: 'run',
        reason: 'given arguments for its tool',
        scope: 'everything',
        files: ['src/a'],
        isEverything: false,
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
      [{}, 'config file config is gone, or no longer a config file'],
    ])('should run everything when the config files are %j', (config, reason) => {
      expect(decide({ granularity: 'file', now: { ...PASSED, configFileHashes: config } })).toMatchObject({
        kind: 'run',
        reason,
        scope: 'everything',
        files: ['src/a', 'src/b', 'src/c'],
        isEverything: true,
      })
    })

    describe('a config file of code, which the import graph has', () => {
      // The config imports lib/x, which imports lib/y
      const graph: ImportGraph = new Map([
        ['config', ['lib/x']],
        ['lib/x', ['lib/y']],
      ])
      const withLib = (y: string) => {
        return filesOf(PASSED.inputFileHashes, { config: 'c' }, PASSED.outputFileHashes, {
          'lib/x': 'x',
          'lib/y': y,
        })
      }
      const passed = (files: TaskFilesNow): TaskRecordEntry => {
        const task = taskOf('file')
        const at = { task, entry: undefined, files, selection: [], root, isForced: true, importGraph: graph }
        return entryAfterPass({
          task,
          decision: decideTask(at),
          previousEntry: undefined,
          filesAtTurn: files,
          outputFileHashesAfterRun: files.outputFileHashes,
          passedAtMs: 1,
          importGraph: graph,
        })!
      }

      it('should skip when nothing it imports changed, and run everything when a file it reaches changed', () => {
        const entry = passed(withLib('y'))
        expect(decide({ granularity: 'file', entry, now: withLib('y'), importGraph: graph }).kind).toBe('skip')
        expect(decide({ granularity: 'file', entry, now: withLib('Y'), importGraph: graph })).toMatchObject({
          kind: 'run',
          reason: 'config file config changed',
          scope: 'everything',
        })
      })

      it("should skip a 'related' task whose input file imports the config file when nothing changed", () => {
        const task = taskOf('related')
        const importing: ImportGraph = new Map([...graph, ['src/a', ['config']]])
        const files = withLib('y')
        const at = { task, entry: undefined, files, selection: [], root, isForced: true, importGraph: importing }
        const entry = entryAfterPass({
          task,
          decision: decideTask(at),
          previousEntry: undefined,
          filesAtTurn: files,
          outputFileHashesAfterRun: files.outputFileHashes,
          passedAtMs: 1,
          importGraph: importing,
        })
        expect(decideTask({ ...at, isForced: false, entry })).toMatchObject({ kind: 'skip' })
      })

      it('should run everything when it imports a file no longer, or one that is gone', () => {
        const entry = passed(withLib('y'))
        const fewer: ImportGraph = new Map([['config', ['lib/x']]])
        expect(decide({ granularity: 'file', entry, now: withLib('y'), importGraph: fewer }).reason).toBe(
          'config file config changed'
        )
        const gone = filesOf(PASSED.inputFileHashes, { config: 'c' }, PASSED.outputFileHashes, { 'lib/x': 'x' })
        expect(decide({ granularity: 'file', entry, now: gone, importGraph: graph }).reason).toBe(
          'config file config changed'
        )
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

      it('should count every change, also outside the selection: it cannot be narrowed', () => {
        const now = filesOf({ 'src/a': 'A', 'src/b': 'b', 'src/c': 'C' }, { config: 'c' }, PASSED.outputFileHashes)
        expect(decide({ now, selection: ['src/b'] })).toEqual({
          kind: 'run',
          reason: 'src/a and 1 more changed',
          scope: 'everything',
          files: ['src/a', 'src/b', 'src/c'],
          isEverything: true,
          changedFiles: ['src/a', 'src/c'],
          removedFiles: [],
        })
        const gone = filesOf({ 'src/b': 'b', 'src/c': 'c' }, { config: 'c' }, PASSED.outputFileHashes)
        expect(decide({ now: gone, selection: ['src/b'] })).toMatchObject({ reason: 'src/a is gone' })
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
      const GRAPH: ImportGraph = new Map([
        ['src/a', ['lib/x']],
        ['src/b', ['lib/y']],
        ['lib/y', ['lib/w']],
        ['lib/w', ['lib/y']],
      ])
      const INPUT = { 'src/a': 'a', 'src/b': 'b', 'src/c': 'c' }
      const IMPORTED = { 'lib/x': 'x', 'lib/y': 'y', 'lib/w': 'w' }
      const task = taskOf('related')
      /** The entry after a pass on everything, with the files and the graph as given. */
      const passed = (files: TaskFilesNow, importGraph: ImportGraph = GRAPH) => {
        const at = { task, files, selection: [], root, isForced: true, importGraph }
        return entryAfterPass({
          task,
          decision: decideTask({ ...at, entry: undefined }),
          previousEntry: undefined,
          filesAtTurn: files,
          outputFileHashesAfterRun: {},
          passedAtMs: 1,
          importGraph,
        })
      }
      const ENTRY = passed(filesOf(INPUT, { config: 'c' }, {}, IMPORTED))
      const decideRelated = (
        input: Record<string, string>,
        imported: Record<string, string>,
        options: { selection?: string[]; importGraph?: ImportGraph } = {}
      ) => {
        return decide({
          granularity: 'related',
          entry: ENTRY,
          now: filesOf({ ...INPUT, ...input }, { config: 'c' }, {}, imported),
          selection: options.selection ?? [],
          importGraph: options.importGraph ?? GRAPH,
        })
      }

      it('should keep, for each input file, one fingerprint of all it reaches', () => {
        expect(Object.keys(ENTRY!.inputFileHashes)).toEqual(['src/a', 'src/b', 'src/c'])
      })

      it('should skip when nothing it reads changed', () => {
        expect(decideRelated({}, IMPORTED)).toEqual({
          kind: 'skip',
          reason: 'nothing it reads changed',
          removedFiles: [],
        })
      })

      it('should run on the input files that reach a changed file', () => {
        expect(decideRelated({}, { ...IMPORTED, 'lib/x': 'X' })).toEqual({
          kind: 'run',
          reason: '1 file changed or import a change',
          scope: 'changed',
          files: ['src/a'],
          isEverything: false,
          changedFiles: ['src/a'],
          removedFiles: [],
        })
      })

      it('should follow imports through others and around cycles', () => {
        expect(decideRelated({ 'src/c': 'C' }, { ...IMPORTED, 'lib/w': 'W' })).toMatchObject({
          reason: '2 files changed or import a change',
          files: ['src/b', 'src/c'],
        })
      })

      it('should run an input file that imports another file now, or no longer imports one', () => {
        const more = new Map([...GRAPH, ['src/c', ['lib/x']]])
        expect(decideRelated({}, IMPORTED, { importGraph: more })).toMatchObject({ files: ['src/c'] })
        const less = new Map([...GRAPH, ['src/a', []]])
        expect(decideRelated({}, IMPORTED, { importGraph: less })).toMatchObject({ files: ['src/a'] })
      })

      it('should run only the input files that reached a file that is gone, not everything', () => {
        const { 'lib/x': _gone, ...rest } = IMPORTED
        expect(decideRelated({}, rest)).toMatchObject({ kind: 'run', scope: 'changed', files: ['src/a'] })
      })

      it('should have nothing to run when input files were only removed', () => {
        expect(
          decide({
            granularity: 'related',
            entry: ENTRY,
            now: filesOf({ 'src/a': 'a', 'src/b': 'b' }, { config: 'c' }, {}, IMPORTED),
            importGraph: GRAPH,
          })
        ).toEqual({ kind: 'skip', reason: 'nothing to run: 1 file removed', removedFiles: ['src/c'] })
      })

      it('should say isEverything when every input file is to be worked on', () => {
        expect(decideRelated({ 'src/a': 'A', 'src/b': 'B', 'src/c': 'C' }, IMPORTED)).toMatchObject({
          isEverything: true,
        })
      })

      it('should work on the input files within the selection, from changes outside it', () => {
        expect(decideRelated({}, { ...IMPORTED, 'lib/w': 'W' }, { selection: ['src/b'] })).toMatchObject({
          kind: 'run',
          files: ['src/b'],
        })
        expect(decideRelated({}, { ...IMPORTED, 'lib/w': 'W' }, { selection: ['src/a'] })).toEqual({
          kind: 'skip',
          reason: 'nothing it reads changed',
          removedFiles: [],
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
