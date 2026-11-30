/**
 * A fixture of the task runner's tests: a state that only tasks change. The notes index is kept where no hash looks,
 * and only the task refreshNotes changes it, reporting how many notes it added.
 */
import { defineState } from '../../../../../../tools/tasks'

/** The index of the notes. A change of it is reported with how many notes were added to it. */
export const notesIndex = defineState<{ addedNoteCount: number }>('notes.index', { isChangedOnlyByTasks: true })
