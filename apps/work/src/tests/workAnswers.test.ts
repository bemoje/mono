import type { WorkEvent } from '../events/workEvents'
/**
 * The owner's answers (`settledBy`, which the `UserPromptSubmit` hook runs): each answered question settled, a number
 * nobody asked or one settled before said and not recorded, and a reply that asks back left open.
 */
import assert from 'node:assert/strict'
import { describe } from 'vitest'
import { it } from 'vitest'
import { settledBy } from '../events/workAnswers'

const question = (q: number, id: string): WorkEvent => {
  return {
    id,
    at: '2026-11-20T09:00:00.000Z',
    type: 'awaiting-owner',
    by: 'lead',
    q,
    question: `Question ${q}?`,
    options: ['yes', 'no'],
  }
}

describe('settledBy', () => {
  it('settledBy settles an open question with the answer given', () => {
    const got = settledBy('Q7 both\nand thanks', [question(7, 'e1')])
    assert.deepEqual(got.events, [{ type: 'settled', by: 'hook', event: 'e1', how: 'answered', answer: 'both' }])
    assert.match(got.say, /Q7.*both/)
    assert.equal(settledBy('Q7: yes, the second', [question(7, 'e1')]).events[0]?.type, 'settled')
  })

  it('settledBy says a number nobody asked, and one settled before, and records neither', () => {
    const settled: WorkEvent = {
      id: 'e2',
      at: '2026-11-20T10:00:00.000Z',
      type: 'settled',
      by: 'hook',
      event: 'e1',
      how: 'answered',
      answer: 'no',
    }
    const got = settledBy('Q7 yes\nQ99 maybe', [question(7, 'e1'), settled])
    assert.deepEqual(got.events, [])
    assert.match(got.say, /Q7 was settled before.*no/)
    assert.match(got.say, /Q99: no question has that number/)
  })

  it('settledBy records nothing for a message with no answer in it', () => {
    assert.deepEqual(settledBy('what about Q7?', [question(7, 'e1')]), { events: [], say: '' })
    for (const message of ['see Q7: no', 'Q7', 'Q7:', 'Q7.', 'about Q7 both']) {
      assert.deepEqual(settledBy(message, [question(7, 'e1')]), { events: [], say: '' }, message)
    }
  })

  it('settledBy takes the answer as the owner writes it: a colon or a space, any case, a space before', () => {
    for (const message of ['Q7 both', 'Q7: both', ' q7 both', 'Q7:both']) {
      assert.deepEqual(
        settledBy(message, [question(7, 'e1')]).events,
        [{ type: 'settled', by: 'hook', event: 'e1', how: 'answered', answer: 'both' }],
        message
      )
    }
  })

  it('settledBy records the first of two answers to one question in a message, and says so', () => {
    const got = settledBy('Q7 yes\nQ7 no', [question(7, 'e1')])
    assert.deepEqual(got.events, [{ type: 'settled', by: 'hook', event: 'e1', how: 'answered', answer: 'yes' }])
    assert.match(got.say, /Q7 is answered twice/)
  })

  it('settledBy settles a proposal of a law as it does a question, and says its text', () => {
    const proposal: WorkEvent = {
      id: 'e3',
      at: '2026-11-20T09:00:00.000Z',
      type: 'law-proposal',
      by: 'lead',
      q: 8,
      change: 'new',
      text: 'Never on a Friday.',
      reason: 'it came up three times',
    }
    const got = settledBy('Q8 yes', [proposal])
    assert.equal(got.events.length, 1)
    assert.match(got.say, /Q8 is answered: yes \(the question: Never on a Friday\.\)/)
  })

  it('settledBy records nothing for a pasted block whose line names a question nobody asked', () => {
    const pasted = 'Here is the log:\nstep 1 done\nQ12 rows were read\nstep 2 done'
    const got = settledBy(pasted, [question(7, 'e1')])
    assert.deepEqual(got.events, [])
    assert.match(got.say, /Q12: no question has that number/)
  })

  it('settledBy leaves a question open when the owner asks back, and says the question as it reads now', () => {
    const reworded: WorkEvent = {
      id: 'e2',
      at: '2026-11-20T09:30:00.000Z',
      type: 'question-reworded',
      by: 'lead',
      of: 'Q7',
      question: 'Question 7, said anew?',
    }
    const got = settledBy('Q7 how do they check it?', [question(7, 'e1'), reworded])
    assert.deepEqual(got.events, [])
    assert.match(
      got.say,
      /Q7: the owner asks back: "how do they check it\?" \(the question: Question 7, said anew\?\)/
    )
    assert.match(got.say, /stays open/)
    // An answer after it settles as ever
    assert.equal(settledBy('Q7 through the token', [question(7, 'e1'), reworded]).events.length, 1)
  })
})
