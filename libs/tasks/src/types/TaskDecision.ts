/**
 * What one task has to do, asked at its turn: nothing (a group), nothing because nothing it reads changed (skip), or
 * run on which files.
 *
 * A skip can still have `removedFiles`: a `'file'` task whose only changes are removed files has nothing to run, and
 * its record entry just loses them.
 */
export type TaskDecision =
  | {
      readonly kind: 'group'
      readonly reason: string
    }
  | {
      readonly kind: 'skip'
      readonly reason: string
      readonly removedFiles: readonly string[]
    }
  | {
      readonly kind: 'run'
      readonly reason: string
      /**
       * `'everything'`: on all its input files (within the selection, for a task that can be narrowed), and the record
       * entry is replaced after the pass. `'changed'`: on the changed files only, and the entry is merged.
       */
      readonly scope: 'everything' | 'changed'
      /** The files to work on, from the root, sorted. */
      readonly files: readonly string[]
      /** `files` is every input file of the task. */
      readonly isEverything: boolean
      /**
       * The input files that are new or changed against its record entry, sorted: within the selection for a task that
       * can be narrowed, all of them for a `'whole'` task. For a `'related'` task with an import graph: those whose
       * closure changed (the file, or a file it reaches through imports).
       */
      readonly changedFiles: readonly string[]
      /** Input files of the last pass that are gone (within the selection, for a task that can be narrowed). */
      readonly removedFiles: readonly string[]
    }
