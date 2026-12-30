import type { ConfigProblem } from '../config/ConfigProblem'

/** The index of a lib and its test, the exports of its package.json, and what breaks the rule of what a lib exports. */
export interface LibIndexFiles {
  /**
   * The content of the index: each file of the source, then of its types, that exports its own name,
   * re-exported by that name only (`export { foo } from './foo'`, `export type { Foo } from './types/Foo'`), or `export {}` when no file
   * does.
   */
  indexTs: string
  /** The content of the test of the index: a test that every export of the index loads. */
  indexTestTs: string
  /**
   * The `exports` of the lib's package.json: the index, each source and type file that is an export by its own name,
   * and each side-effect entry by its own name.
   */
  exports: Record<string, string>
  /**
   * What breaks the rule of what a lib exports: a file that is not one export named as the file, a value among the
   * types or a type among the values, the same file name among both, and a file of any other directory of the source
   * that exports more than its own name. The cleanup fails for them.
   */
  problems: ConfigProblem[]
}
