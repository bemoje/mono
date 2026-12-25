import type { ConfigProblem } from '../config/ConfigProblem'

/** What `createLibIndexFiles` returns. */
export interface LibIndexFiles {
  /**
   * The content of src/index.ts: each file of src/, then of src/types/, that exports its own name, re-exported by that
   * name only (`export { foo } from './foo'`, `export type { Foo } from './types/Foo'`), or `export {}` when no file
   * does.
   */
  indexTs: string
  /** The content of src/tests/index.test.ts: a test that every export of the index loads. */
  indexTestTs: string
  /**
   * The `exports` of the lib's package.json: the index, each file of src/ and of src/types/ by its own name, and each
   * side-effect entry (`getLibSideEffectEntries`) by its own name.
   */
  exports: Record<string, string>
  /**
   * What breaks the rule of what a lib exports: a file that is not one export named as the file, a value in
   * src/types/ or a type in src/, a name of a file in both src/ and src/types/, and a file of any other folder of src/
   * that exports more than its own name. `dk cleanup` fails for them.
   */
  problems: ConfigProblem[]
}
