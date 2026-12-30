import type { DefinedSubtask } from '../works/workDefinition'
import type { RecordingContext } from './recordingContext'
import { SPEC_FILE_NAME } from '../works/workNames'
import type { Work } from '../works/works'
import fs from 'node:fs'
import { located } from '../works/workDirectories'
import { requireOneOpenWork } from '../works/works'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { withAddedSubtask } from '../works/specText'
import { worksOf } from '../works/works'

/**
 * Adds a subtask to the open work `name` names, after the ones there: into its spec, where every subtask is.
 *
 * @throws When it names no open work, or several, or the spec would be no definition with the subtask: it stays as it
 *   was then.
 */
export function addSubtask(
  context: RecordingContext,
  name: string,
  /** `<title> (<kind>, <model>)`. */
  line: string
): { readonly work: Work; readonly subtask: DefinedSubtask } {
  const work = located(context.mainCheckout, requireOneOpenWork(worksOf(context.events), name))
  const file = resolveWritable(context.mainCheckout, `${work.directory}/${SPEC_FILE_NAME}`)
  const { spec, subtask } = withAddedSubtask(fs.readFileSync(file, 'utf8'), line)
  fs.writeFileSync(file, spec)
  return { work, subtask }
}
