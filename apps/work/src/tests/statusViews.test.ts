import { LAW_BOOK } from './helpers/lawBook'
import { STATUS_TEXT } from '../status/statusViews'
import { appendEvents } from '../events/eventStore'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gitThatSays } from './helpers/gatheredFacts'
import { it } from 'vitest'
import { makeViews } from '../status/statusViews'
import path from 'node:path'
import { readEvents } from '../events/eventStore'
import { useTempDir } from './helpers/useTempDir'

const NOW = new Date('2026-12-12T12:00:00.000Z')

describe(makeViews.name, () => {
  const main = useTempDir()
  const make = (now = NOW) => {
    return makeViews(main.path, { run: gitThatSays(), laws: LAW_BOOK.laws, now })
  }

  it('should write the text view whole, and give what was gathered and what needs attention', () => {
    appendEvents(main.path, [{ type: 'found', by: 'lead', where: 'libs/x', what: 'a fact' }], {
      now: NOW.getTime(),
    })
    const { facts, attention } = make()
    expect(facts.events).toHaveLength(1)
    expect(attention).toEqual([])
    const text = fs.readFileSync(path.join(main.path, STATUS_TEXT), 'utf8')
    expect(text).toMatch(/^# Work status \(made 2026-12-12T12:00:00\.000Z; the site: yarn work serve\)/)
    expect(text).toContain('- found: libs/x: a fact')
    const strays = fs.readdirSync(path.join(main.path, '.work')).filter((name) => {
      return name.endsWith('.tmp')
    })
    expect(strays).toEqual([])
  })

  it('should drop the events of a piece closed over a week ago', () => {
    const longAgo = Date.parse('2026-11-20T12:00:00.000Z')
    appendEvents(
      main.path,
      [
        { type: 'work-opened', by: 'lead', work: 'w-1-old', title: 'Old' },
        { type: 'work-closed', by: 'lead', work: 'w-1-old', outcome: 'done' },
      ],
      { now: longAgo }
    )
    appendEvents(main.path, [{ type: 'note', by: 'lead', text: 'kept' }], { now: NOW.getTime() })
    make()
    const types = readEvents(main.path).map((event) => {
      return event.type
    })
    expect(types).toEqual(['note'])
  })
})
