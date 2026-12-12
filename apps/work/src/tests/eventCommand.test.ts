import { Command } from '@bemoje/cli/Command'
import { EVENT_FIELDS } from '../events/workEvents'
import { LAW_BOOK } from './helpers/lawBook'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import type { WorkContext } from '../commands/workContext'
import { addEventCommands } from '../commands/eventCommand'
import { appendEvents } from '../events/eventStore'
import { describe } from 'vitest'
import { eventOfOptions } from '../commands/eventCommand'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { lawBookText } from '../laws/lawBookFile'
import path from 'node:path'
import { recordEvent } from '../commands/eventCommand'
import { useTempDir } from './helpers/useTempDir'
import { workEvent } from './helpers/workEvent'

const AT = '2026-12-12T10:00:00.000Z'
const EVENTS = [
  workEvent(1, AT, { type: 'work-opened', work: 'w-1-laws', title: 'Laws' }),
  workEvent(2, AT, { type: 'awaiting-owner', q: 12, question: 'Now?', options: ['yes', 'no'] }),
  workEvent(3, AT, { type: 'law-proposal', q: 13, change: 'new', text: 'A law.', reason: 'why' }),
]
const context = (over: Partial<WorkContext> = {}): WorkContext => {
  return { main: 'unused', events: EVENTS, by: 'lead', ...over }
}

describe(eventOfOptions.name, () => {
  it('should make the event of the options, each field named as its option', () => {
    const opts = {
      question: 'May it be published?',
      options: ['Publish it.', 'Wait.'],
      says: ['yes', 'wait'],
      pick: 'yes',
      holdsUp: 'the release',
      work: '1',
      // An option that was not given, and one that is no field
      why: undefined,
      help: false,
    }
    expect(eventOfOptions('awaiting-owner', opts, context())).toEqual({
      type: 'awaiting-owner',
      by: 'lead',
      work: 'w-1-laws',
      question: 'May it be published?',
      options: ['Publish it.', 'Wait.'],
      says: ['yes', 'wait'],
      pick: 'yes',
      holdsUp: 'the release',
    })
  })

  it('should read a number and a list of numbers from the text an option gives, and one text as a list of one', () => {
    expect(eventOfOptions('law-doubted', { law: '2', missing: 'the check' }, context())).toMatchObject({ law: 2 })
    const opened = eventOfOptions('work-opened', { title: 'Laws', tasks: ['7', '8'] }, context())
    expect(opened).toMatchObject({ tasks: [7, 8] })
    expect(eventOfOptions('order-set', { list: 'only this' }, context())).toMatchObject({ list: ['only this'] })
    // A list option that was not given is an empty list: no field, and a required one is missing
    expect(eventOfOptions('work-opened', { title: 'Laws', tasks: [] }, context())).not.toHaveProperty('tasks')
    expect(() => {
      return eventOfOptions('order-set', { list: [] }, context())
    }).toThrow(/order-set: list is missing/)
    expect(() => {
      return eventOfOptions('law-doubted', { law: 'two', missing: 'x' }, context())
    }).toThrow(/--law is a whole number, not two/)
  })

  it('should say who records: an agent from a worktree of its own, and the agent an event is about', () => {
    const event = eventOfOptions('agent-reported', { did: 'built it', agent: 'a54' }, context({ by: 'agent' }))
    expect(event).toEqual({ type: 'agent-reported', by: 'agent', agent: 'a54', did: 'built it' })
  })

  it('should take the question a settled event names by its number, and any other word as an id', () => {
    expect(eventOfOptions('settled', { event: 'q12', how: 'done' }, context())).toMatchObject({ event: 'e2' })
    expect(eventOfOptions('settled', { event: 'e9', how: 'dropped' }, context())).toMatchObject({ event: 'e9' })
    expect(() => {
      return eventOfOptions('settled', { event: 'Q99', how: 'done' }, context())
    }).toThrow(/--event Q99: no question has that number/)
  })

  it('should take only a question there is for a rewording: not a proposal, not a number nobody asked', () => {
    expect(eventOfOptions('question-reworded', { of: 'q12', question: 'New words?' }, context())).toMatchObject({
      of: 'Q12',
    })
    for (const of of ['Q13', 'Q99', 'twelve']) {
      expect(() => {
        return eventOfOptions('question-reworded', { of }, context())
      }).toThrow(/no question \(awaiting-owner\) has that number/)
    }
  })

  it('should refuse a piece that is not open, a missing field, and a value that is not allowed', () => {
    expect(() => {
      return eventOfOptions('note', { text: 'x', work: 'absent' }, context())
    }).toThrow(/"absent" names 0 of them/)
    expect(() => {
      return eventOfOptions('deferred', { what: 'the docs' }, context())
    }).toThrow(/deferred: until is missing/)
    expect(() => {
      return eventOfOptions('settled', { event: 'e9', how: 'maybe' }, context())
    }).toThrow(/settled: how is "maybe"/)
  })
})

describe(recordEvent.name, () => {
  const main = useTempDir()

  it('should write the event and give its id, with the number of a question', () => {
    const lines = recordEvent(context({ main: main.path }), {
      type: 'awaiting-owner',
      by: 'lead',
      question: 'Now?',
      options: ['yes'],
    })
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatch(/^\d+-[0-9a-f]{8} Q1$/)
    expect(recordEvent(context({ main: main.path }), { type: 'note', by: 'lead', text: 'x' })[0]).toMatch(
      /^\d+-[0-9a-f]{8}$/
    )
  })

  it('should print the laws of the situation an event is: a doubt of a law is using one', () => {
    fs.mkdirSync(path.join(main.path, '.claude'))
    fs.writeFileSync(path.join(main.path, LAW_BOOK_FILE), lawBookText(LAW_BOOK))
    const lines = recordEvent(context({ main: main.path }), {
      type: 'law-doubted',
      by: 'lead',
      law: 2,
      missing: 'the check',
    })
    expect(lines[1]).toMatch(/^The laws that hold now \(`USING_A_LAW`\):/)
  })
})

describe(addEventCommands.name, () => {
  const cli = addEventCommands(new Command('event'))

  it('should add a command for each type of event, with an option for each of its fields but its number', () => {
    expect(Object.keys(cli.commands)).toEqual(Object.keys(EVENT_FIELDS))
    const longNames = (type: string) => {
      return (cli.commands as Record<string, { options: { long?: string; name: string }[] }>)[type]!.options.map(
        (option) => {
          return option.name
        }
      )
    }
    expect(longNames('awaiting-owner')).toEqual([
      'work',
      'agent',
      'question',
      'options',
      'says',
      'pick',
      'kind',
      'why',
      'how',
      'holdsUp',
    ])
    expect(longNames('order-set')).toEqual(['work', 'agent', 'list'])
  })

  it('should parse the options of a type into what makes its event', () => {
    const parsed = cli.parseArgv([
      'awaiting-owner',
      '--question',
      'Now?',
      '--options',
      'Yes, now',
      'Later',
      '--holds-up',
      'x',
    ])
    expect(parsed.errors).toBeUndefined()
    expect(eventOfOptions('awaiting-owner', parsed.opts as Record<string, unknown>, context())).toEqual({
      type: 'awaiting-owner',
      by: 'lead',
      question: 'Now?',
      options: ['Yes, now', 'Later'],
      holdsUp: 'x',
    })
  })

  it('should report a required field that is not given, and a value that is no choice', () => {
    expect(cli.parseArgv(['deferred', '--what', 'the docs']).errors?.join(' ')).toMatch(/until/)
    expect(cli.parseArgv(['settled', '--event', 'e1', '--how', 'maybe']).errors?.join(' ')).toMatch(/maybe/)
  })
})
