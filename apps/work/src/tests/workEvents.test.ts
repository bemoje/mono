import { EVENT_FIELDS } from '../events/workEvents'
import { LAW_BOOK } from './helpers/workRepo'
import type { WorkEvent } from '../events/workEvents'
import { answersIn } from '../events/workEvents'
import { checkedEvent } from '../events/workEvents'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { messageOf } from './helpers/workRepo'
import { openMatters } from '../events/workEvents'
import { pick } from './helpers/workRepo'
import { questionAsNow } from '../events/workEvents'
import { withoutLongClosed } from '../events/workEvents'

const WRITTEN_AT = '2026-12-01T10:00:00Z'
const event = (id: string, body: object, at = WRITTEN_AT) => {
  return { id, at, by: 'lead', ...body } as unknown as WorkEvent
}

describe(checkedEvent.name, () => {
  it('takes an event of every type with just its required fields', () => {
    for (const [type, fields] of Object.entries(EVENT_FIELDS)) {
      const input: Record<string, unknown> = { type, by: 'lead' }
      for (const [name, field] of Object.entries(fields)) {
        const any = field.kind === 'number' ? 1 : field.kind === 'texts' ? ['a'] : 'a'
        input[name] = field.required ? (field.values?.[0] ?? any) : undefined
      }
      expect(messageOf(checkedEvent, input), type).toBe('')
    }
  })

  it('names what is wrong', () => {
    const note = { type: 'note', by: 'lead', text: 'a' }
    const cases: [unknown, string][] = [
      ['x', 'an event is an object'],
      [{ type: 'nope', by: 'lead' }, '"nope" is no type'],
      [{ ...note, text: undefined }, 'note: text is missing'],
      [{ ...note, extra: 1 }, 'extra is not a field'],
      [{ ...note, by: 'nobody' }, 'by is "nobody"'],
      [{ type: 'order-set', by: 'lead', list: ['a', ' '] }, 'not a list of texts'],
    ]
    for (const [input, message] of cases) {
      expect(messageOf(checkedEvent, input)).toContain(message)
    }
  })
})

describe('what the events say', () => {
  it('openMatters leaves out what a settled event names, and a doubt of a repealed law', () => {
    const doubt = event('3', { type: 'law-doubted', law: 1, missing: 'm' })
    const events = [event('1', { type: 'blocked', on: 'ci' }), event('2', { type: 'note', text: 'n' }), doubt]
    const settled = event('4', { type: 'settled', event: '1', how: 'done' })
    expect(pick(openMatters([...events, settled], LAW_BOOK.laws), 'id')).toEqual(['3'])
    const repealed = { ...LAW_BOOK.laws[0]!, repealed: { on: '2026-12-05', why: 'old' } }
    expect(pick(openMatters(events, [repealed]), 'id')).toEqual(['1'])
  })

  it('answersIn reads lines that begin with a question number, with a colon or a space', () => {
    const lines = answersIn('hi\nQ12: yes\n  q3 later, ok\nQ4:\nnot Q5 here')
    expect(lines).toEqual([
      { q: 12, answer: 'yes' },
      { q: 3, answer: 'later, ok' },
    ])
  })

  it('questionAsNow lays what each reworded says over the question, the newest last', () => {
    const asked = event('a', { type: 'awaiting-owner', q: 7, question: 'Which?', options: ['1'], says: ['1'] })
    const reworded = (body: object) => {
      return event('b', { type: 'question-reworded', of: 'q7', ...body })
    }
    const events = [asked, reworded({ question: 'Which now?' }), reworded({ options: ['x'], pick: 'x' })]
    const now = questionAsNow(events, asked as WorkEvent & { type: 'awaiting-owner' })
    expect(now).toMatchObject({ question: 'Which now?', options: ['x'], pick: 'x' })
    expect(now.says).toBeUndefined()
  })
})

describe(withoutLongClosed.name, () => {
  const now = Date.parse('2026-12-20T00:00:00Z')

  it('drops a piece closed over a week ago, old sessions and settled things of no piece, keeps what is open', () => {
    const closed = (id: string, work: string, at: string) => {
      return event(id, { type: 'work-closed', work }, at)
    }
    const events = [
      event('1', { type: 'work-opened', work: 'w-1-a' }),
      closed('2', 'w-1-a', '2026-12-05T00:00:00Z'),
      closed('3', 'w-2-b', '2026-12-19T00:00:00Z'),
      event('4', { type: 'session-started', how: 'startup' }),
      event('5', { type: 'blocked', on: 'ci' }),
      event('6', { type: 'deferred', what: 'x', until: 'y' }),
      event('7', { type: 'settled', event: '5', how: 'done' }, '2026-12-02T00:00:00Z'),
      event('8', { type: 'order-set', list: ['a'] }),
      event('9', { type: 'order-set', list: ['b'] }, '2026-12-02T00:00:00Z'),
    ]
    expect(pick(withoutLongClosed(events, now), 'id')).toEqual(['3', '6', '9'])
  })
})
