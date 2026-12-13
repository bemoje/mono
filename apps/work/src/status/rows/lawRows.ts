/** The rows of Laws: each law with what is open about it, and the new laws proposed. */
import type { EventOf } from './rowValues'
import type { Law } from '../../laws/Law'
import type { StatusFacts } from '../statusGather'
import type { StatusLine } from '../../page/statusPage'
import type { StatusRow } from '../../page/statusPage'
import type { StatusValue } from '../../page/statusPage'
import { cited } from './rowValues'
import { line } from './rowValues'
import { newest } from './rowValues'
import { plural } from './rowValues'
import { recordOf } from './eventWords'
import { said } from './rowValues'
import { text } from './rowValues'
import { titled } from './rowValues'

type LawMatter = EventOf<'law-doubted'> | EventOf<'law-broken'> | EventOf<'law-proposal'>

const WORD_OF_LAW_MATTER: Readonly<Record<LawMatter['type'], string>> = {
  'law-doubted': 'doubt',
  'law-broken': 'broken',
  'law-proposal': 'proposal',
}

/** What a matter of a law says. */
function lawMatterText(event: LawMatter): string {
  if (event.type === 'law-doubted') {
    return event.missing
  }
  return event.type === 'law-broken' ? `${event.what}; done: ${event.done}` : `${event.change}: ${event.text}`
}

function lawMatterLine(event: LawMatter): StatusLine {
  return {
    key: [{ time: event.at, as: 'short' }],
    value: [
      { dim: WORD_OF_LAW_MATTER[event.type] },
      ...('q' in event && event.q !== undefined ? [{ ref: `Q${event.q}` } as const] : []),
      { md: lawMatterText(event) },
    ],
  }
}

/** "1 doubt, 2 breaches, 1 proposal": the open matters of a law, counted. */
function countedLawMatters(about: readonly LawMatter[]): string {
  const countOf = (type: LawMatter['type']) => {
    return about.filter((event) => {
      return event.type === type
    }).length
  }
  const breaches = countOf('law-broken')
  return [
    ...(countOf('law-doubted') > 0 ? [plural(countOf('law-doubted'), 'doubt')] : []),
    ...(breaches > 0 ? [breaches > 1 ? `${breaches} breaches` : '1 breach'] : []),
    ...(countOf('law-proposal') > 0 ? [plural(countOf('law-proposal'), 'proposal')] : []),
  ].join(', ')
}

/** How a law is kept, in words. */
function keptBy(law: Law): string {
  const { by, through } = law.enforced
  return `${by === 'reader' ? 'the reader' : `a ${by}`}${through ? ` (${through})` : ''}`
}

/** What a law is: its situations with their reasons and checks, what a breach breaks, how it is kept. */
function lawLines(law: Law): StatusLine[] {
  return [
    ...law.when.flatMap((one) => {
      return [line('When', [{ code: one.when }, { md: one.reason }]), line('Check', [{ md: one.check }])]
    }),
    ...law.unless.map((one) => {
      return line('Unless', [{ code: one.when }, ...(one.reason ? [{ md: one.reason }] : [])])
    }),
    line('If broken', [{ md: law.consequence }]),
    line('Kept by', text(keptBy(law))),
    line('Made', text(law.made)),
    ...(law.repealed ? [line('Repealed', text(`${law.repealed.on}: ${law.repealed.why}`))] : []),
  ]
}

/** A law as its row, with what is open about it under it. */
function lawRow(law: Law, about: readonly LawMatter[]): StatusRow {
  const name = cited(law.number)
  const matters: StatusValue = { state: countedLawMatters(about), tone: 'attn' }
  return {
    tab: 'laws',
    id: name,
    group: law.repealed ? 'repealed' : 'standing',
    filter: law.repealed ? 'done' : 'open',
    count: about.length,
    ...(law.repealed ? {} : { acts: { law: law.number } }),
    ...titled(law.law),
    cells: {
      name: text(name),
      severity: text(law.severity.toLowerCase()),
      ...(about.length > 0 ? { matters: [matters] } : {}),
    },
    newsAt: newest(
      `${law.made}T00:00:00.000Z`,
      ...about.map((event) => {
        return event.at
      })
    ),
    blocks: [
      [
        { lines: lawLines(law) },
        ...(about.length > 0 ? [{ label: 'Open matters', lines: about.map(lawMatterLine) }] : []),
      ],
    ],
    record: [],
  }
}

/** A proposed law that has no number yet, as a row of its own. */
function proposedLawRow(event: EventOf<'law-proposal'>): StatusRow {
  return {
    tab: 'laws',
    id: `proposed:${event.id}`,
    group: 'proposed',
    filter: 'open',
    count: 1,
    ...titled(event.text),
    cells: { name: event.q === undefined ? [] : [{ ref: `Q${event.q}` }], matters: text('a new law') },
    newsAt: event.at,
    blocks: [[{ lines: said('Why', event.reason) }]],
    record: recordOf(event, ['text', 'reason']),
  }
}

/** The laws, each with what is open about it, then the new laws proposed. */
export function lawRows(facts: StatusFacts, open: ReadonlySet<string>): StatusRow[] {
  const openMattersOfLaws = facts.events.filter((event): event is LawMatter => {
    const isOfALaw = event.type === 'law-doubted' || event.type === 'law-broken' || event.type === 'law-proposal'
    return isOfALaw && open.has(event.id)
  })
  const ofLaws = facts.laws.map((law) => {
    const about = openMattersOfLaws.filter((event) => {
      return event.law === law.number
    })
    return lawRow(law, about)
  })
  const proposed = openMattersOfLaws.flatMap((event) => {
    return event.type === 'law-proposal' && event.law === undefined ? [proposedLawRow(event)] : []
  })
  return [...ofLaws, ...proposed]
}
