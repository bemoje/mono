/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import { trimNotes } from './trimNotes'

/** Trims the notes on `topic` in place, as `trimNotes` does; its task does not declare the file in `outputFiles`. */
export async function trimNotesUndeclared(topic: string, options: { dir: string }): Promise<boolean> {
  return trimNotes(topic, options)
}
