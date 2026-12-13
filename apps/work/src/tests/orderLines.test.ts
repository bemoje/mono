import type { PieceTask } from '../pieces/pieceTasks'
import { WRITTEN_AT } from './helpers/fixtures'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { recordedOrder } from '../pieces/orderLines'
import { storedEvent } from './helpers/fixtures'
import { valuesOf } from './helpers/assertions'

describe(recordedOrder.name, () => {
  const task = (n: number, title: string, state: PieceTask['state'] = 'todo') => {
    return { n, title, state }
  }
  const sitePiece = {
    piece: { handle: 'w-2-site', number: 2 },
    tasks: [task(1, 'Build the page'), task(2, 'Ship'), task(3, 'Test it', 'done'), task(4, 'Doc', 'done')],
  }
  const apiPiece = { piece: { handle: 'w-3-api', number: 3 }, tasks: [task(1, 'Other')] }
  const order = (list: string[], work?: string) => {
    return [storedEvent('o', WRITTEN_AT, { type: 'order-set', list, work })]
  }

  it('matches a line to its piece and task, not inside a path or a longer name, and leaves it out of Up next', () => {
    const lines = [
      'w-2 task 1: page',
      'w-3-api task 1: x',
      'task 2 of it',
      'free line',
      'tasks 3 and 4',
      'tasks 1 and 2',
    ]
    // there is one: the order names the pieces
    const { lines: matched, upNext } = recordedOrder(order(lines, 'w-2-site'), [sitePiece, apiPiece])!
    expect(valuesOf(matched, 'work')).toEqual([
      'w-2-site',
      'w-3-api',
      'w-2-site',
      undefined,
      'w-2-site',
      undefined,
    ])
    expect(valuesOf(matched, 'task')).toEqual([1, 1, 2, undefined, undefined, undefined])
    expect(matched[4]?.tasks).toEqual([3, 4])
    expect(valuesOf(upNext, 'text')).toEqual(['free line', 'tasks 1 and 2'])
    const named = ['.work/2026-12-12-w-2-site/x.md', 'w-2-site-longer name', 'do w-2-site now']
    expect(valuesOf(recordedOrder(order(named), [sitePiece])?.lines ?? [], 'work')).toEqual([
      undefined,
      undefined,
      'w-2-site',
    ])
  })
})
