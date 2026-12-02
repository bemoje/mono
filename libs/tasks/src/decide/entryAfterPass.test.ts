import type { EntryAfterPassInput } from './entryAfterPass'
import type { Granularity } from '../task/Task'
import type { TaskDecision } from './TaskDecision'
import type { TaskFilesNow } from '../files/TaskFileHashes'
import assert from 'node:assert'
import { defineTask } from '../task/defineTask'
import { describe } from 'vitest'
import { entryAfterPass } from './entryAfterPass'
import { expect } from 'vitest'
import { it } from 'vitest'

const filesOf = (
  input: Record<string, string>,
  config: Record<string, string> = {},
  output: Record<string, string> = {},
  imported?: Record<string, string>
): TaskFilesNow => ({
  inputFileHashes: input,
  configFileHashes: config,
  outputFileHashes: output,
  ...(imported ? { importedFileHashes: imported } : {}),
})

const run = (
  scope: 'everything' | 'changed',
  files: string[],
  removedFiles: string[] = [],
  isEverything = false,
  changedFiles: string[] = files
): TaskDecision => ({ kind: 'run', reason: 'r', scope, files, isEverything, changedFiles, removedFiles })

const taskOf = (granularity: Granularity = 'file') =>
  defineTask({ name: 't', run() {}, inputFiles: ['**'], granularity })

const after = (input: Omit<EntryAfterPassInput, 'task' | 'passedAtMs'> & { granularity?: Granularity }) => {
  const { granularity, ...rest } = input
  return entryAfterPass({ task: taskOf(granularity), passedAtMs: 2, ...rest })
}

const PREVIOUS = { ...filesOf({ a: '1', b: '1', c: '1' }, { config: '1' }, { out: '1' }), passedAtMs: 1 }

describe(entryAfterPass.name, () => {
  it('examples', () => {
    expect(() => {
      // A 'file' task ran on b, the one file that changed, and c is gone
      const entry = entryAfterPass({
        task: taskOf('file'),
        decision: run('changed', ['b'], ['c']),
        previousEntry: PREVIOUS,
        filesAtTurn: filesOf({ a: '1', b: '2' }, { config: '1' }, { out: '1' }),
        outputFileHashesAfterRun: { out: '2' },
        passedAtMs: 2,
      })
      assert.deepStrictEqual(entry, {
        passedAtMs: 2,
        configFileHashes: { config: '1' },
        inputFileHashes: { a: '1', b: '2' },
        outputFileHashes: { out: '2' },
      })
    }).not.toThrow()
  })

  it('should leave no entry for a group', () => {
    expect(
      after({
        decision: { kind: 'group', reason: 'r' },
        previousEntry: PREVIOUS,
        filesAtTurn: filesOf({}),
        outputFileHashesAfterRun: {},
      })
    ).toBeUndefined()
  })

  describe('a skip', () => {
    it('should keep the entry as it was', () => {
      const decision: TaskDecision = { kind: 'skip', reason: 'r', removedFiles: [] }
      const at = { decision, filesAtTurn: filesOf({}), outputFileHashesAfterRun: {} }
      expect(after({ ...at, previousEntry: PREVIOUS })).toBe(PREVIOUS)
      expect(after({ ...at, previousEntry: undefined })).toBeUndefined()
    })

    it('should take the removed files out of the entry, and keep the rest', () => {
      expect(
        after({
          decision: { kind: 'skip', reason: 'r', removedFiles: ['a', 'c'] },
          previousEntry: PREVIOUS,
          filesAtTurn: filesOf({ b: '1' }),
          outputFileHashesAfterRun: {},
        })
      ).toEqual({ ...PREVIOUS, inputFileHashes: { b: '1' } })
    })
  })

  describe('a run on some files', () => {
    it('should merge: the files it worked on get the hashes seen at its turn, removed files leave, the rest stays', () => {
      expect(
        after({
          decision: run('changed', ['b', 'd'], ['c']),
          previousEntry: PREVIOUS,
          filesAtTurn: filesOf({ a: '9', b: '2', d: '1' }, { config: '1' }),
          outputFileHashesAfterRun: {},
        })
      ).toEqual({
        passedAtMs: 2,
        configFileHashes: { config: '1' },
        inputFileHashes: { a: '1', b: '2', d: '1' },
        outputFileHashes: {},
      })
    })

    it('should merge into nothing when there is no entry', () => {
      expect(
        after({
          decision: run('changed', ['b']),
          previousEntry: undefined,
          filesAtTurn: filesOf({ a: '1', b: '2' }),
          outputFileHashesAfterRun: {},
        })?.inputFileHashes
      ).toEqual({ b: '2' })
    })
  })

  describe('a run on everything', () => {
    it('should replace the entry with the hashes seen at its turn', () => {
      expect(
        after({
          decision: run('everything', ['a', 'b', 'd'], ['c'], true),
          previousEntry: PREVIOUS,
          filesAtTurn: filesOf({ a: '2', b: '2', d: '2' }, { other: '1' }, { out: '1' }),
          outputFileHashesAfterRun: { out: '2', more: '1' },
        })
      ).toEqual({
        passedAtMs: 2,
        configFileHashes: { other: '1' },
        inputFileHashes: { a: '2', b: '2', d: '2' },
        outputFileHashes: { more: '1', out: '2' },
      })
    })

    it('should keep only the files it worked on when a selection narrowed it', () => {
      expect(
        after({
          decision: run('everything', ['a'], [], false),
          previousEntry: PREVIOUS,
          filesAtTurn: filesOf({ a: '2', b: '2' }),
          outputFileHashesAfterRun: {},
        })?.inputFileHashes
      ).toEqual({ a: '2' })
    })

    it('should keep no input files for a task that declares none', () => {
      expect(
        after({
          decision: run('everything', [], [], true),
          previousEntry: undefined,
          filesAtTurn: filesOf({}, { config: '1' }),
          outputFileHashesAfterRun: { out: '1' },
        })
      ).toEqual({
        passedAtMs: 2,
        configFileHashes: { config: '1' },
        inputFileHashes: {},
        outputFileHashes: { out: '1' },
      })
    })
  })

  describe('its own output files', () => {
    it('should keep the hash after the run of an input file it writes itself, so its rewrite does not run it again', () => {
      expect(
        after({
          decision: run('changed', ['a', 'b']),
          previousEntry: PREVIOUS,
          filesAtTurn: filesOf({ a: '2', b: '2', c: '1' }, {}, { a: '2' }),
          outputFileHashesAfterRun: { a: '3', b: '3' },
        })?.inputFileHashes
      ).toEqual({ a: '3', b: '3', c: '1' })
    })

    it('should leave out an input file that it wrote and removed', () => {
      expect(
        after({
          decision: run('everything', ['a', 'b'], [], true),
          previousEntry: PREVIOUS,
          filesAtTurn: filesOf({ a: '2', b: '2' }, {}, { a: '2' }),
          outputFileHashesAfterRun: {},
        })?.inputFileHashes
      ).toEqual({ b: '2' })
    })

    it('should do the same for a config file that it writes itself', () => {
      expect(
        after({
          decision: run('everything', [], [], true),
          previousEntry: PREVIOUS,
          filesAtTurn: filesOf({}, { config: '1', gone: '1', kept: '1' }, { config: '1', gone: '1' }),
          outputFileHashesAfterRun: { config: '2' },
        })?.configFileHashes
      ).toEqual({ config: '2', kept: '1' })
    })
  })

  describe("a 'related' task with an import graph", () => {
    // a and b import x; c imports nothing
    const importGraph = new Map([
      ['a', ['x']],
      ['b', ['x']],
    ])
    const BEFORE = { ...filesOf({ a: '1', b: '1', c: '1' }, {}, {}, { x: '1' }), passedAtMs: 1 }
    const BEFORE_ENTRY = { ...BEFORE, inputFileHashes: { a: '1', b: '1', c: '1', x: '1' } }
    const related = (
      decision: TaskDecision,
      imported: Record<string, string>,
      input = { a: '1', b: '1', c: '1' }
    ) =>
      after({
        granularity: 'related',
        importGraph,
        decision,
        previousEntry: BEFORE_ENTRY,
        filesAtTurn: filesOf(input, {}, {}, imported),
        outputFileHashesAfterRun: {},
      })?.inputFileHashes

    it('should give a changed file its new hash when every input file it affects was worked on', () => {
      expect(related(run('changed', ['a', 'b'], [], false, ['x']), { x: '2' })).toEqual({
        a: '1',
        b: '1',
        c: '1',
        x: '2',
      })
    })

    it('should keep the old hash of a changed file when the selection left out an input file it affects', () => {
      expect(related(run('changed', ['a'], [], false, ['x']), { x: '2' })).toEqual({
        a: '1',
        b: '1',
        c: '1',
        x: '1',
      })
    })

    it('should leave a new file unrecorded when the selection left out an input file it affects', () => {
      const graph = new Map([...importGraph, ['a', ['x', 'y']], ['b', ['y']]])
      expect(
        after({
          granularity: 'related',
          importGraph: graph,
          decision: run('changed', ['a'], [], false, ['y']),
          previousEntry: BEFORE_ENTRY,
          filesAtTurn: filesOf({ a: '1', b: '1', c: '1' }, {}, {}, { x: '1', y: '1' }),
          outputFileHashesAfterRun: {},
        })?.inputFileHashes
      ).toEqual({ a: '1', b: '1', c: '1', x: '1' })
    })

    it('should keep, after everything narrowed, only the files whose every affected input file was worked on', () => {
      expect(
        related(run('everything', ['a', 'c'], [], false, []), { x: '2' }, { a: '2', b: '2', c: '2' })
      ).toEqual({
        a: '2',
        c: '2',
      })
    })

    it('should drop, when it merges, a recorded file that it no longer reads', () => {
      // a no longer imports x
      expect(
        after({
          granularity: 'related',
          importGraph: new Map([['b', ['y']]]),
          decision: run('changed', ['a'], [], false, ['a']),
          previousEntry: BEFORE_ENTRY,
          filesAtTurn: filesOf({ a: '2', b: '1', c: '1' }, {}, {}, {}),
          outputFileHashesAfterRun: {},
        })?.inputFileHashes
      ).toEqual({ a: '2', b: '1', c: '1' })
    })

    it('should keep all it read after everything', () => {
      expect(related(run('everything', ['a', 'b', 'c'], [], true, []), { x: '2' })).toEqual({
        a: '1',
        b: '1',
        c: '1',
        x: '2',
      })
    })

    it("should not use the graph for a task that is not 'related'", () => {
      expect(
        after({
          granularity: 'file',
          importGraph: new Map([['b', ['a']]]),
          decision: run('changed', ['a']),
          previousEntry: PREVIOUS,
          filesAtTurn: filesOf({ a: '2', b: '1', c: '1' }),
          outputFileHashesAfterRun: {},
        })?.inputFileHashes
      ).toEqual({ a: '2', b: '1', c: '1' })
    })
  })
})
