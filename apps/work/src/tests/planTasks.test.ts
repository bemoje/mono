import { linesOutsideFences } from '../pieces/planTasks'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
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
})

describe(linesOutsideFences.name, () => {
  it.todo('should give the lines outside fenced code blocks, a fence of more characters closed only by as many')
})
