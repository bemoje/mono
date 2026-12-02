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
       * Of what it reads, the files that are new or changed against its record entry, sorted: all it reads when it has
       * no entry. Within the selection, but for a `'related'` task with an import graph, whose changes are looked for
       * in all it reads (its input files and what they import) and whose `files` are those they affect.
       */
      readonly changedFiles: readonly string[]
      /** Input files of the last pass that are gone (within the selection, for a task that can be narrowed). */
      readonly removedFiles: readonly string[]
    }
