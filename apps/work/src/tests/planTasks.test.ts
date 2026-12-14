import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { BLANK_TASK_HEADING } from '../pieces/planTasks'
import { planTasks } from '../pieces/planTasks'

describe(planTasks.name, () => {
  it('reads tasks and their steps, with Windows line endings, and nothing inside a fenced code block', () => {
    const text =
      '### Task 1: First\r\n- [ ] **Step 1: One** more\r\n- [x] **Step 2: Two**\r\n### Task 2: Second  \r\n'
    expect(planTasks(text)).toEqual([
      { n: 1, title: 'First', steps: ['One', 'Two'] },
      { n: 2, title: 'Second', steps: [] },
    ])
    expect(planTasks('### Task 1: A\n```md\n### Task 2: no\n```\n~~~~\n### Task 3: no\n~~~\n~~~~\n')).toHaveLength(
      1
    )
  })

  it("should read the blank plan's line as no task, and the steps under it as no task's", () => {
    expect(planTasks(`# Plain\n\n${BLANK_TASK_HEADING}\n`)).toEqual([])
    const filledAfter = `### Task 1: A (opus)\n${BLANK_TASK_HEADING}\n- [ ] **Step 1: Lost**\n### Task 2: B\n`
    expect(planTasks(filledAfter)).toEqual([
      { n: 1, title: 'A (opus)', steps: [] },
      { n: 2, title: 'B', steps: [] },
    ])
    expect(planTasks('### Task 1: <title> (opus)')).toHaveLength(1)
  })
})
