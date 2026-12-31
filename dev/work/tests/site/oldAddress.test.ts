import { describe } from 'vitest'
import { expect } from 'vitest'
import { fromOldAddress } from '../../site/src/utils/oldAddress'
import { it } from 'vitest'

describe(fromOldAddress.name, () => {
  it('should open the front page for an old link, and the page of a work or task for one that names it', () => {
    const newOfOld = {
      '#/inbox': '#/',
      '#/tasks': '#/',
      '#/works': '#/',
      '#/activity': '#/',
      '#/activity/1700000000000-00000001': '#/',
      '#/inbox/a1b2c3': '#/',
      '#/inbox/gate-log': '#/',
      '#timeline': '#/',
      '#/inbox/Q21': '#/Q21',
      '#waiting/Q21': '#/Q21',
      '#/inbox/w-12': '#/w-12',
      '#now/w-12-site': '#/w-12',
      '#/works/w-12': '#/w-12',
      '#/works/w-12/subtask-3': '#/w-12/subtask-3',
      '#/tasks/t-3/subtask-1': '#/t-3/subtask-1',
      '#laws/LAW-4': '#/laws/LAW-4',
      // those of now stay
      '#/w-12/Q21': '#/w-12/Q21',
      '#/Q21': '#/Q21',
      '#/reports/todo-tests': '#/reports/todo-tests',
    }

    for (const [old, now] of Object.entries(newOfOld)) {
      expect(fromOldAddress(old), old).toBe(now)
    }
  })
})
