import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { planTasks } from '../pieces/planTasks'

/** A task as a plan writes it: steps, a file in a fenced block that holds headings of its own, and more steps. */
const TASK_WITH_A_FILE_IN_IT = [
  '### Task 6: `GUIDE.md` is rewritten, and the checks join the gate',
  '',
  '**Files:**',
  '',
  '- Modify: `GUIDE.md`',
  '',
  '- [ ] **Step 1: Replace `GUIDE.md` with exactly this text**',
  '',
  '````md',
  '# How to read this file',
  '',
  '## Laws',
  '',
  '### Task 99: a heading of the file, not of the plan',
  '',
  '```sh',
  'yarn precommit',
  '```',
  '',
  '- [ ] **Step 9: a line of the file, not of the plan**',
  '````',
  '',
  '- [ ] **Step 2: Run the gate**',
  '- [x] **Step 3: Commit**',
].join('\n')

describe(planTasks.name, () => {
  it('should read tasks and their steps', () => {
    const tasks = planTasks(
      '# Plan\n\n### Task 1: The list\n\n- [ ] **Step 1: Write the test**\n\ntext\n\n- [x] **Step 2: Commit**\n\n---\n\n### Task 2: The text `made`\n'
    )
    expect(tasks).toEqual([
      { n: 1, title: 'The list', steps: ['Write the test', 'Commit'] },
      { n: 2, title: 'The text `made`', steps: [] },
    ])
  })

  it('should read no task of a text that has none, and no step before the first task', () => {
    expect(planTasks('')).toEqual([])
    expect(planTasks('# Plan\n\n- [ ] **Step 1: Before any task**\n')).toEqual([])
  })

  it('should read no task or step inside a code block, however it is fenced', () => {
    const plan =
      '### Task 6: Rewrite\n\n```md\n## Laws\n### Task 99: not one\n- [ ] **Step 9: not one**\n```\n\n````md\n```ts\n```\n### Task 98: not one\n````\n\n~~~\n### Task 97: not one\n~~~\n\n- [ ] **Step 1: Real**\n'
    expect(planTasks(plan)).toEqual([{ n: 6, title: 'Rewrite', steps: ['Real'] }])
  })

  it('should read a step whose title is followed by text on the same line, and Windows line endings', () => {
    const plan =
      '### Task 3: Files\r\n\r\n- [ ] **Step 3: Write `x.ts`**, with a file comment\r\n- [ ] **Step 4: Run**\r\n'
    expect(planTasks(plan)).toEqual([{ n: 3, title: 'Files', steps: ['Write `x.ts`', 'Run'] }])
  })

  it('should read a task that holds a file with headings of its own: its steps, and nothing of the file', () => {
    expect(planTasks(TASK_WITH_A_FILE_IN_IT)).toEqual([
      {
        n: 6,
        title: '`GUIDE.md` is rewritten, and the checks join the gate',
        steps: ['Replace `GUIDE.md` with exactly this text', 'Run the gate', 'Commit'],
      },
    ])
  })
})
