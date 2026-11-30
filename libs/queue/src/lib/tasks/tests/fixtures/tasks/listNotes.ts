// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/listNotes.ts
import { defineTask } from '../../../../../../tools/tasks'
import { notesIndex } from '../states/notesIndex'
import { plainParser } from '../../../../../../tools/tasks'
import { whenChanged } from '../../../../../../tools/tasks'

export const listNotes = defineTask(import.meta.url, {
  description: 'List the notes of the notes index, when notes were added to it',
  parser: plainParser({ options: { dir: { valueType: 'string', isRequired: true } } }),
  run: async (options) => (await import('../functions/listNotes')).listNotes(options),
  // A change that added no note leaves the list as it was
  readsState: [whenChanged(notesIndex, (change) => change.addedNoteCount > 0)],
  outputFiles: ['out/note-list.txt'],
})
