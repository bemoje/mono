import { EVENT_FIELDS } from '../src/events/eventFields'
import { WRITTEN_AT } from './helpers/fixtures'
import { answersToRecord } from '../src/events/ownerAnswers'
import { checkedEvent } from '../src/events/eventFields'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { messageOf } from './helpers/assertions'
import { valuesOf } from './helpers/assertions'
import { storedEvent } from './helpers/fixtures'
import { withoutLongClosed } from '../src/events/eventRetention'

describe(checkedEvent.name, () => {
  it('takes an event of every type with just its required fields', () => {
    for (const [type, fields] of Object.entries(EVENT_FIELDS)) {
      const input: Record<string, unknown> = { type, by: 'lead' }
      for (const [name, field] of Object.entries(fields)) {
        const placeholder = field.kind === 'number' ? 1 : field.kind === 'texts' ? ['a'] : 'a'
        input[name] = field.required ? (field.values?.[0] ?? placeholder) : undefined
      }
      if (type === 'awaiting-owner') {
        input.pick = 'a'
      }
      expect(messageOf(checkedEvent, input), type).toBe('')
    }
  })

  it('refuses a non-object, an unknown type, a missing field, an extra field, a wrong by, a list with a blank text', () => {
    const note = { type: 'note', by: 'lead', text: 'a' }
    const cases: [unknown, string][] = [
      ['x', 'an event is an object'],
      [{ type: 'nope', by: 'lead' }, '"nope" is no type'],
      [{ ...note, text: undefined }, 'note: text is missing'],
      [{ ...note, extra: 1 }, 'extra is not a field'],
      [{ ...note, by: 'nobody' }, 'by is "nobody"'],
      [
        { type: 'awaiting-owner', by: 'lead', question: 'q', options: ['a', ' '], pick: 'a' },
        'not a list of texts',
      ],
      [{ type: 'order-set', by: 'lead', list: ['a'] }, '"order-set" is no type'],
    ]
    for (const [input, message] of cases) {
      expect(messageOf(checkedEvent, input)).toContain(message)
    }
  })

  it('should refuse a question of more than four options, new or reworded, saying why', () => {
    const options = ['a', 'b', 'c', 'd']
    const asked = { type: 'awaiting-owner', by: 'lead', question: 'Q?', options, pick: 'a' }
    const reworded = { type: 'question-reworded', by: 'lead', of: 'Q1', options }
    for (const event of [asked, reworded]) {
      expect(messageOf(checkedEvent, event)).toBe('')
      expect(messageOf(checkedEvent, { ...event, options: [...options, 'e'] })).toContain(
        'options holds 5, at most 4: the chat prompt takes no more'
      )
    }
  })

  it('should refuse a question without a pick, a decision and an action, and take a rewording without one', () => {
    const asked = { type: 'awaiting-owner', by: 'lead', question: 'Q?', options: ['a', 'b'] }
    for (const kind of ['decision', 'action']) {
      expect(messageOf(checkedEvent, { ...asked, kind })).toBe(
        'awaiting-owner: pick is missing: a question always has a pick, the recommended option first'
      )
    }
    expect(messageOf(checkedEvent, { type: 'question-reworded', by: 'lead', of: 'Q1', options: ['b'] })).toBe('')
  })

  it('should refuse an event that names a work and a task', () => {
    const note = { type: 'note', by: 'lead', text: 'a' }
    expect(messageOf(checkedEvent, { ...note, work: 'w-1-a', task: 't-1-b' })).toContain('names a work and a task')
    expect(messageOf(checkedEvent, { ...note, task: 't-1-b' })).toBe('')
  })

  it('should refuse an awaiting-owner without its question or options, and take a question-reworded with neither', () => {
    const asked = { type: 'awaiting-owner', by: 'lead', question: 'Q?', options: ['a'], pick: 'a' }
    expect(messageOf(checkedEvent, asked)).toBe('')
    expect(messageOf(checkedEvent, { ...asked, question: undefined })).toBe('awaiting-owner: question is missing')
    expect(messageOf(checkedEvent, { ...asked, options: undefined })).toBe('awaiting-owner: options is missing')
    expect(messageOf(checkedEvent, { type: 'question-reworded', by: 'lead', of: 'Q1' })).toBe('')
  })
})

describe(withoutLongClosed.name, () => {
  const now = Date.parse('2026-12-20T00:00:00Z')

  it('drops a work closed over a week ago, old sessions, settled things of no work; keeps what is open', () => {
    const closed = (id: string, work: string, at: string) => {
      return storedEvent(id, at, { type: 'work-closed', work })
    }
    const events = [
      storedEvent('1', WRITTEN_AT, { type: 'work-opened', work: 'w-1-a' }),
      closed('2', 'w-1-a', '2026-12-05T00:00:00Z'),
      closed('3', 'w-2-b', '2026-12-19T00:00:00Z'),
      storedEvent('4', WRITTEN_AT, { type: 'session-started', how: 'startup' }),
      storedEvent('5', WRITTEN_AT, { type: 'blocked', on: 'ci' }),
      storedEvent('6', WRITTEN_AT, { type: 'deferred', what: 'x', until: 'y' }),
      storedEvent('7', '2026-12-02T00:00:00Z', { type: 'settled', event: '5', how: 'done' }),
    ]
    expect(valuesOf(withoutLongClosed(events, now), 'id')).toEqual(['3', '6'])
  })

  it("should drop a task's events a week after it closed", () => {
    const events = [
      storedEvent('1', WRITTEN_AT, { type: 'task-opened', task: 't-1-a' }),
      storedEvent('2', '2026-12-05T00:00:00Z', { type: 'task-closed', task: 't-1-a' }),
      storedEvent('3', WRITTEN_AT, { type: 'task-opened', task: 't-2-b' }),
      storedEvent('4', '2026-12-19T00:00:00Z', { type: 'task-closed', task: 't-2-b' }),
    ]
    expect(valuesOf(withoutLongClosed(events, now), 'id')).toEqual(['3', '4'])
  })
})

describe(answersToRecord.name, () => {
  const asked = storedEvent('a', WRITTEN_AT, {
    type: 'awaiting-owner',
    q: 1,
    question: 'Build it?',
    options: ['yes'],
  })
  const law = storedEvent('l', WRITTEN_AT, {
    type: 'law-proposal',
    q: 2,
    change: 'new',
    text: 'No sleeping',
    reason: 'r',
  })

  it('settles an open question and a proposal with the answer, as the owner writes it', () => {
    const { events, say } = answersToRecord('Q1: build\n  q2 yes', [asked, law])
    expect(events).toEqual([
      { type: 'settled', by: 'hook', event: 'a', how: 'answered', answer: 'build' },
      { type: 'settled', by: 'hook', event: 'l', how: 'answered', answer: 'yes' },
    ])
    expect(say).toContain('(the question: Build it?)')
  })

  it('records nothing for a number nobody asked, a settled one, a second answer, or a question back', () => {
    const settled = storedEvent('s', '2026-12-02T10:00:00Z', {
      type: 'settled',
      by: 'owner',
      event: 'l',
      how: 'answered',
      answer: 'ok',
    })
    const { events, say } = answersToRecord('Q9: x\nQ2: again\nQ1: why?\nQ1: a', [asked, law, settled])
    expect(events).toEqual([])
    for (const said of ['Q9: no question has that number', 'Q2 was settled before (2026-12-02: ok)']) {
      expect(say).toContain(said)
    }
    expect(say).toContain('Q1: the owner asks back')
    expect(answersToRecord('Q1: a\nQ1: b', [asked]).say).toContain('answered twice')
  })
})

describe('gate-passed', () => {
  it('should leave a gate-passed out a week after it was recorded, as the records of the hooks', () => {
    const now = Date.parse('2026-12-20T00:00:00Z')
    const passed = (id: string, at: string) => {
      return storedEvent(id, at, { type: 'gate-passed', gate: 'prepush', head: 'abc' })
    }
    const events = [
      passed('1', '2026-12-12T23:59:59Z'),
      passed('2', '2026-12-13T00:00:00Z'),
      passed('3', '2026-12-19T00:00:00Z'),
    ]
    expect(valuesOf(withoutLongClosed(events, now), 'id')).toEqual(['2', '3'])
  })

  it('should keep an old gate-passed while a work or task opened before it is open, and drop it once that is closed', () => {
    const now = Date.parse('2026-12-20T00:00:00Z')
    const opened = storedEvent('1', '2026-12-01T00:00:00Z', { type: 'task-opened', task: 't-1-a', title: 'a' })
    const passed = storedEvent('2', '2026-12-05T00:00:00Z', { type: 'gate-passed', gate: 'prepush', head: 'abc' })
    const before = storedEvent('3', '2026-11-30T00:00:00Z', { type: 'gate-passed', gate: 'prepush', head: 'abc' })
    const closed = storedEvent('4', '2026-12-10T00:00:00Z', { type: 'task-closed', task: 't-1-a' })
    expect(valuesOf(withoutLongClosed([opened, passed, before], now), 'id')).toEqual(['1', '2'])
    expect(valuesOf(withoutLongClosed([opened, passed, before, closed], now), 'id')).toEqual([])
  })
})
