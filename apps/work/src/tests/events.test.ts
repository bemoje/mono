import { EVENT_FIELDS } from '../events/eventFields'
import type { BaseFields } from '../events/eventFields'
import type { FieldsOfType } from '../events/eventFields'
import { REWORDABLE_FIELDS } from '../events/eventFields'
import type { NewEvent } from '../events/writtenEvent'
import type { EventType } from '../events/writtenEvent'
import { WRITTEN_AT } from './helpers/fixtures'
import { answersToRecord } from '../events/ownerAnswers'
import { LAW_BOOK } from './helpers/fixtures'
import type { WrittenEvent } from '../events/writtenEvent'
import { answerLinesOf } from '../events/ownerAnswers'
import { checkedEvent } from '../events/eventFields'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { messageOf } from './helpers/assertions'
import { openMatters } from '../events/openMatters'
import { valuesOf } from './helpers/assertions'
import { hasAnswerLine } from '../events/ownerAnswers'
import { questionAsReworded } from '../events/questions'
import { questionName } from '../events/questions'
import { questionNumberOfName } from '../events/questions'
import { storedEvent } from './helpers/fixtures'
import { withoutLongClosed } from '../events/eventRetention'

describe(checkedEvent.name, () => {
  it('takes an event of every type with just its required fields', () => {
    for (const [type, fields] of Object.entries(EVENT_FIELDS)) {
      const input: Record<string, unknown> = { type, by: 'lead' }
      for (const [name, field] of Object.entries(fields)) {
        const placeholder = field.kind === 'number' ? 1 : field.kind === 'texts' ? ['a'] : 'a'
        input[name] = field.required ? (field.values?.[0] ?? placeholder) : undefined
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
      [{ type: 'awaiting-owner', by: 'lead', question: 'q', options: ['a', ' '] }, 'not a list of texts'],
      [{ type: 'order-set', by: 'lead', list: ['a'] }, '"order-set" is no type'],
    ]
    for (const [input, message] of cases) {
      expect(messageOf(checkedEvent, input)).toContain(message)
    }
  })

  it('should refuse a design or a plan of a new work-opened: only an old one holds them', () => {
    const opened = { type: 'work-opened', by: 'lead', title: 't' }
    expect(messageOf(checkedEvent, opened)).toBe('')
    for (const field of ['design', 'plan']) {
      expect(messageOf(checkedEvent, { ...opened, [field]: 'a.md' })).toContain(`${field} is not a field`)
    }
  })

  it.todo('should refuse an event that names a work and a task')

  it('should refuse an awaiting-owner without its question or options, and take a question-reworded with neither', () => {
    const asked = { type: 'awaiting-owner', by: 'lead', question: 'Q?', options: ['a'] }
    expect(messageOf(checkedEvent, asked)).toBe('')
    expect(messageOf(checkedEvent, { ...asked, question: undefined })).toBe('awaiting-owner: question is missing')
    expect(messageOf(checkedEvent, { ...asked, options: undefined })).toBe('awaiting-owner: options is missing')
    expect(messageOf(checkedEvent, { type: 'question-reworded', by: 'lead', of: 'Q1' })).toBe('')
  })
})

describe('the types of events, made from EVENT_FIELDS (expectTypeOf)', () => {
  type NewEventOf<Type extends EventType> = Extract<NewEvent, { readonly type: Type }>
  type WrittenEventOf<Type extends EventType> = Extract<WrittenEvent, { readonly type: Type }>

  it('should give each type of NewEvent the fields of EVENT_FIELDS and by, required where the table says', () => {
    type FieldNames = { [Type in EventType]: keyof NewEventOf<Type> }
    type NamesInTable = { [Type in EventType]: 'type' | keyof BaseFields | keyof FieldsOfType[Type] }
    expectTypeOf<FieldNames>().toEqualTypeOf<NamesInTable>()
    expectTypeOf<NewEventOf<'note'>>().toEqualTypeOf<{
      readonly type: 'note'
      readonly by: 'hook' | 'lead' | 'agent' | 'owner'
      readonly text: string
      readonly work?: string
      readonly task?: string
      readonly agent?: string
      readonly session?: string
    }>()
  })

  it('should type a text that names its values as one of them, a list as a readonly array, and the work of a subtask-done or commit-placed as required', () => {
    expectTypeOf<NewEventOf<'work-closed'>['outcome']>().toEqualTypeOf<'done' | 'given-up'>()
    expectTypeOf<NewEventOf<'awaiting-owner'>['kind']>().toEqualTypeOf<'decision' | 'action' | undefined>()
    expectTypeOf<NewEventOf<'awaiting-owner'>['options']>().toEqualTypeOf<readonly string[]>()
    expectTypeOf<NewEventOf<'subtask-done'>['work']>().toEqualTypeOf<string>()
    expectTypeOf<NewEventOf<'commit-placed'>['work']>().toEqualTypeOf<string>()
    expectTypeOf<NewEventOf<'note'>['work']>().toEqualTypeOf<string | undefined>()
  })

  it('should give a design, a plan and own builds to a WrittenEvent of work-opened, and not to a NewEvent of it', () => {
    expectTypeOf<WrittenEventOf<'work-opened'>['design']>().toEqualTypeOf<string | undefined>()
    expectTypeOf<WrittenEventOf<'work-opened'>['plan']>().toEqualTypeOf<string | undefined>()
    expectTypeOf<WrittenEventOf<'work-opened'>['tasks']>().toEqualTypeOf<readonly number[] | undefined>()
    expectTypeOf<NewEventOf<'work-opened'>>().not.toHaveProperty('design')
    expectTypeOf<NewEventOf<'work-opened'>>().not.toHaveProperty('plan')
    expectTypeOf<NewEventOf<'work-opened'>>().not.toHaveProperty('tasks')
    expectTypeOf<WrittenEventOf<'note'>>().not.toHaveProperty('design')
  })
})

describe(openMatters.name, () => {
  it('leaves out what a settled event names, and a doubt of a repealed law', () => {
    const doubt = storedEvent('3', WRITTEN_AT, { type: 'law-doubted', law: 1, missing: 'm' })
    const events = [
      storedEvent('1', WRITTEN_AT, { type: 'blocked', on: 'ci' }),
      storedEvent('2', WRITTEN_AT, { type: 'note', text: 'n' }),
      doubt,
    ]
    const settled = storedEvent('4', WRITTEN_AT, { type: 'settled', event: '1', how: 'done' })
    expect(valuesOf(openMatters([...events, settled], LAW_BOOK.laws), 'id')).toEqual(['3'])
    const repealed = { ...LAW_BOOK.laws[0], repealed: { on: '2026-12-05', why: 'old' } }
    expect(valuesOf(openMatters(events, [repealed]), 'id')).toEqual(['1'])
  })
})

describe(answerLinesOf.name, () => {
  it('reads lines that begin with a question number, with a colon or a space', () => {
    const lines = answerLinesOf('hi\nQ12: yes\n  q3 later, ok\nQ4:\nnot Q5 here')
    expect(lines).toEqual([
      { q: 12, answer: 'yes' },
      { q: 3, answer: 'later, ok' },
    ])
  })
})

describe(hasAnswerLine.name, () => {
  it('is a message with a line that answers a question, not a number alone or one inside a sentence', () => {
    expect([hasAnswerLine('ok\nQ2 yes'), hasAnswerLine('Q2'), hasAnswerLine('see Q2: yes')]).toEqual([
      true,
      false,
      false,
    ])
  })
})

describe(questionName.name, () => {
  it('names a question Q and its number, and reads the number of such a name only', () => {
    const asked = storedEvent('a', WRITTEN_AT, {
      type: 'awaiting-owner',
      q: 7,
      question: 'Which?',
      options: ['1'],
    })
    const note = storedEvent('b', WRITTEN_AT, { type: 'note', text: 't' })
    expect([questionName(asked), questionName(note)]).toEqual(['Q7', undefined])
    const names = ['Q12', 'q3', '12', 'Q', 'Q1x', ' Q1']
    expect(names.map(questionNumberOfName)).toEqual([12, 3, undefined, undefined, undefined, undefined])
  })
})

describe(questionAsReworded.name, () => {
  it('lays what each reworded says over the question, the newest last', () => {
    const asked = storedEvent('a', WRITTEN_AT, {
      type: 'awaiting-owner',
      q: 7,
      question: 'Which?',
      options: ['1'],
      says: ['1'],
    })
    const reworded = (body: object) => {
      return storedEvent('b', WRITTEN_AT, { type: 'question-reworded', of: 'q7', ...body })
    }
    const events = [asked, reworded({ question: 'Which now?' }), reworded({ options: ['x'], pick: 'x' })]
    // The cast holds because the event above is an awaiting-owner, which storedEvent does not say
    const now = questionAsReworded(events, asked as WrittenEvent & { type: 'awaiting-owner' })
    expect(now).toMatchObject({ question: 'Which now?', options: ['x'], pick: 'x' })
    expect(now.says).toBeUndefined()
  })

  it('should lay over each part of a question a rewording names (every one of REWORDABLE_FIELDS), and not its of or by', () => {
    const asked = storedEvent('a', WRITTEN_AT, {
      type: 'awaiting-owner',
      q: 7,
      question: 'Which?',
      options: ['1'],
    })
    const parts: Record<string, unknown> = {}
    for (const field of REWORDABLE_FIELDS) {
      const { kind, values } = EVENT_FIELDS['question-reworded'][field]!
      parts[field] = kind === 'texts' ? [`new ${field}`] : (values?.[0] ?? `new ${field}`)
    }
    const reworded = storedEvent('b', WRITTEN_AT, { type: 'question-reworded', by: 'agent', of: 'Q7', ...parts })
    // The cast holds because the event above is an awaiting-owner, which storedEvent does not say
    const now = questionAsReworded([asked, reworded], asked as WrittenEvent & { type: 'awaiting-owner' })
    expect(now).toMatchObject(parts)
    expect(now).toMatchObject({ id: 'a', by: 'lead', q: 7 })
    expect(now).not.toHaveProperty('of')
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

  it.todo("should drop a task's events a week after it closed")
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
})
