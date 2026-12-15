/**
 * What the pane reads of a row of the Inbox that is no question: a law proposal, a doubt, a breach, a thing put off,
 * a thing left open. Pure.
 */
import type { InboxRow } from './inboxRows'
import type { InboxThing } from './inboxRows'
import type { LeftOpenEvent } from './inboxRows'
import type { SiteFacts } from '../../../src/server/siteFacts'
import { clockTime } from './times'
import { whoWords } from './settlements'

/** A fact of a matter: its name and what it says. */
type MatterFact = readonly [name: string, value: string]

/** What the pane reads of a matter: a headline, notes, and its facts by name. */
export type MatterDetail = {
  readonly headline: string
  readonly notes: readonly string[]
  readonly facts: readonly MatterFact[]
}

/** A row and the thing it stands for, of one kind. */
type RowOf<Kind extends InboxThing['kind']> = {
  readonly row: InboxRow
  readonly thing: Extract<InboxThing, { kind: Kind }>
}

const DETAIL_OF_KIND: {
  readonly [Kind in InboxThing['kind']]?: (of: RowOf<Kind>, facts: SiteFacts | undefined) => MatterDetail
} = {
  proposal: ({ thing: { event } }) => {
    const law: MatterFact[] = event.law === undefined ? [] : [['Law', `LAW-${event.law}`]]
    return { headline: event.text, notes: [event.reason], facts: [...law, recordedFact(event)] }
  },
  doubt: ({ row, thing: { event } }, facts) => {
    return lawMatterDetail(row, { event, notes: [`What is missing: ${event.missing}`] }, facts)
  },
  breach: ({ row, thing: { event } }, facts) => {
    const notes = [`What happened: ${event.what}`, `Done about it: ${event.done}`]
    return lawMatterDetail(row, { event, notes }, facts)
  },
  leftOpen: ({ thing: { event } }) => {
    return { ...leftOpenWords(event), facts: [recordedFact(event)] }
  },
}

/** What a thing left open says: its headline and its notes. */
function leftOpenWords(event: LeftOpenEvent): Omit<MatterDetail, 'facts'> {
  switch (event.type) {
    case 'deferred': {
      return { headline: event.what, notes: [`Put off until ${event.until}.`] }
    }
    case 'blocked': {
      return { headline: event.on, notes: ['The work waits on this.'] }
    }
    case 'found': {
      return { headline: event.what, notes: [`Found in ${event.where}.`] }
    }
  }
}

/** What the pane reads of a row: by the kind of its thing; its title alone for a kind with no detail. */
export function matterDetailOf(row: InboxRow, facts: SiteFacts | undefined): MatterDetail {
  // The cast holds because the table's function for a kind takes the thing of that kind, which row.thing is
  const detailOf = DETAIL_OF_KIND[row.thing.kind] as
    ((of: RowOf<InboxThing['kind']>, facts: SiteFacts | undefined) => MatterDetail) | undefined
  return detailOf ? detailOf({ row, thing: row.thing }, facts) : { headline: row.title, notes: [], facts: [] }
}

function recordedFact(event: { readonly at: string; readonly by: string }): MatterFact {
  return ['Recorded', `${clockTime(event.at)} by ${whoWords(event.by)}`]
}

/** A doubt or a breach: the law it is of, with its severity, and its notes. */
function lawMatterDetail(
  row: InboxRow,
  matter: {
    readonly event: { readonly law: number; readonly at: string; readonly by: string }
    readonly notes: readonly string[]
  },
  facts: SiteFacts | undefined
): MatterDetail {
  const law = facts?.laws.find((one) => {
    return one.number === matter.event.law
  })
  const named = law ? `${row.label}, ${law.severity}` : row.label
  return {
    headline: law?.law ?? row.title,
    notes: matter.notes,
    facts: [['Law', named], recordedFact(matter.event)],
  }
}
