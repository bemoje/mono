// A fixture of the task runner's tests: a task file only declares (P1); its function is ../functions/refreshNotes.ts
import { defineTask } from '../../../../../../tools/tasks'
import { notesIndex } from '../states/notesIndex'
import { plainParser } from '../../../../../../tools/tasks'

export const refreshNotes = defineTask(import.meta.url, {
  description: 'Add notes on a topic to the notes index, which only tasks change',
  parser: plainParser({
    positionals: [{ name: 'topic' }],
    options: {
      dir: { valueType: 'string', isRequired: true },
      count: { valueType: 'number', isRequired: true, description: 'How many notes to add' },
      silent: { valueType: 'boolean', description: 'Report nothing of the change' },
      strict: { valueType: 'boolean', description: 'Also report a change of a state it does not declare' },
      breakOff: {
        valueType: 'boolean',
        description: 'Fail once the notes are added, as a task stopped half way does',
      },
    },
  }),
  run: async (topic, options) => (await import('../functions/refreshNotes')).refreshNotes(topic, options),
  changesState: [notesIndex],
})
