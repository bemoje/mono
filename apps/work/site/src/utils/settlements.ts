/** How a thing was settled and who recorded it, in the owner's words, and what became of an Inbox row. Pure. */
import type { InboxRow } from './inboxRows'
import type { InboxThing } from './inboxRows'
import type { SiteFacts } from '../../../src/server/siteFacts'
import { clockTime } from './times'

const SETTLED_HOW_WORDS: Readonly<Record<string, string>> = {
  'answered': 'answered',
  'done': 'done',
  'dropped': 'dropped',
  'made-a-law': 'made into a law',
  'refused': 'refused',
}
const WRITER_WORDS: Readonly<Record<string, string>> = {
  owner: 'you',
  lead: 'the lead',
  agent: 'an agent',
  hook: 'a hook',
}

/** How a thing was settled, in words: `made into a law`; a way the site does not know, as the data says it. */
export function settledHowWords(how: string): string {
  return SETTLED_HOW_WORDS[how] ?? how
}

/** Who recorded something, in words: `the lead`, `you`. */
export function whoWords(by: string): string {
  return WRITER_WORDS[by] ?? by
}

/** What became of a row that left the Inbox: by what the data says of it, in a sentence the pane can lead with. */
export function goneWords(row: InboxRow, facts: SiteFacts): string {
  const id = eventIdOf(row.thing)
  const settled = facts.events.findLast((event) => {
    return event.type === 'settled' && event.event === id
  })
  if (settled?.type === 'settled') {
    const answer = settled.answer ? `: ${settled.answer}` : ''
    return `${row.label} was ${settledHowWords(settled.how)} at ${clockTime(settled.at)} by ${whoWords(settled.by)}${answer}.`
  }
  if (row.thing.kind === 'agent') {
    return `${row.label} reported.`
  }
  if (row.thing.kind === 'piece') {
    return `${row.label} was closed.`
  }
  return row.thing.kind === 'line'
    ? `Line ${row.label} left the order: it was set anew, or a plan holds it now.`
    : `${row.label} is no longer open.`
}

/** The event that stands for a row, when one does: what a `settled` names. */
function eventIdOf(thing: InboxThing): string | undefined {
  if (thing.kind === 'question') {
    return thing.question.asked.id
  }
  return 'event' in thing ? thing.event.id : undefined
}
