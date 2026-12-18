import type { PaletteItem } from '../../site/src/utils/paletteItems'
import type { SiteFacts } from '../server/siteFacts'
import type { SiteWork } from '../server/siteFacts'
import type { SiteSubtask } from '../server/siteFacts'
import { agentTitle } from '../../site/src/utils/agentLook'
import { DESCRIPTION_MAX_LENGTH } from '../agents/agentHookEvents'
import { shownDids } from '../../site/src/utils/agentDids'
import { age } from '../../site/src/utils/times'
import { SILENT_END_MS } from '../agents/agentStatus'
import { whenWords } from '../../site/src/utils/times'
import { agentRunsOf } from '../../site/src/utils/agentRuns'
import { storedEvent } from './helpers/fixtures'
import { gitSaying } from './helpers/fixtures'
import { inboxRowNames } from '../../site/src/utils/inboxRows'
import { siteFacts } from '../server/siteFacts'
import { useTempRepo } from './helpers/tempRepo'
import { writeScenario } from './helpers/tempRepo'
import { shortAge } from '../../site/src/utils/times'
import { ago } from '../../site/src/utils/times'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fromOldAddress } from '../../site/src/utils/oldAddress'
import { it } from 'vitest'
import { keyCapsOf } from '../../site/src/utils/keyLabels'
import { keyLabelOf } from '../../site/src/utils/keyLabels'
import { emptyLawFields } from '../../site/src/utils/lawForm'
import { markedParts } from '../../site/src/utils/paletteRank'
import { parseLawFieldsDraft } from '../../site/src/utils/lawForm'
import { nextChipId } from '../../site/src/utils/listChips'
import { isWorkPlace } from '../../site/src/utils/workNames'
import { placeOfReference } from '../../site/src/utils/references'
import { questionLabel } from '../../site/src/utils/questionNames'
import { questionRowName } from '../../site/src/utils/questionNames'
import { shortWorkName } from '../../site/src/utils/workNames'
import { progressWidth } from '../../site/src/utils/workLook'
import { reviewWords } from '../../site/src/utils/workLook'
import { stageWords } from '../../site/src/utils/workLook'
import { subtaskModelWords } from '../../site/src/utils/workLook'
import { rankItems } from '../../site/src/utils/paletteRank'
import { shortSpan } from '../../site/src/utils/times'
import { timeText } from '../../site/src/utils/times'
import { ApiError } from '../../site/src/api/ApiError'
import { REQUEST_TIMEOUT_MS } from '../../site/src/api/siteApi'
import { answerText } from '../../site/src/utils/answerable'
import { connectionLossWords } from '../../site/src/utils/refusals'
import { lineTotals } from '../../site/src/utils/fileChanges'
import { countOf } from '../../site/src/utils/countOf'
import { notLiveWords } from '../../site/src/utils/refusals'
import { refusalOf } from '../../site/src/utils/refusals'

const repo = useTempRepo()
const now = Date.parse('2026-12-13T12:00:00Z')
const isoSecondsBefore = (seconds: number) => {
  return new Date(now - seconds * 1000).toISOString()
}

describe(age.name, () => {
  it('says how long ago in a word, and nothing for a time that is none', () => {
    const words = [5, 25, 240, 5 * 3600, 3 * 86400].map((seconds) => {
      return age(now, isoSecondsBefore(seconds))
    })
    expect(words.join()).toBe('now,20 s,4 min,5 h,3 d')
    expect(age(now, 'nonsense')).toBe('')
  })
})

describe(ago.name, () => {
  it('says how long ago in a word with ago after it', () => {
    expect([ago(now, isoSecondsBefore(5)), ago(now, isoSecondsBefore(240))]).toEqual(['just now', '4 min ago'])
  })
})

describe(shortSpan.name, () => {
  it('says how long a span is in a unit', () => {
    const units = [6, 47 * 60, 2 * 3600].map((seconds) => {
      return shortSpan(seconds * 1000)
    })
    expect(units.join()).toBe('6s,47m,2h')
  })
})

describe(shortAge.name, () => {
  it('says how long ago in a unit', () => {
    expect(shortAge(now, isoSecondsBefore(125))).toBe('2m')
  })
})

describe(timeText.name, () => {
  it('says nothing in any style for a time that is none', () => {
    const styles = ['age', 'clock', 'short'] as const
    expect(
      styles.map((style) => {
        return timeText(now, 'nonsense', style)
      })
    ).toEqual(['', '', ''])
  })
})

describe(fromOldAddress.name, () => {
  it('sends an old address to its place, drops the dialog, and gives a new address as it is', () => {
    const old = ['#now/w-3-x', '#now/Q21', '#waiting', '#decisions/e1/dialog', '#laws/LAW-4']
    expect(old.map(fromOldAddress).join()).toBe('#/w-3,#/inbox/Q21,#/inbox,#/activity/e1,#/laws/LAW-4')
    expect(fromOldAddress('#/inbox/Q1')).toBe('#/inbox/Q1')
  })

  it('should give the plain Inbox, with no error, for the addresses of the order that is gone: #/inbox/order-4 and #now/next-3', () => {
    writeScenario(repo.path)
    const names = inboxRowNames(siteFacts(repo.path, { run: gitSaying(), now }))
    const addresses = ['#/inbox/order-4', '#now/next-3'].map(fromOldAddress)
    expect(addresses).toEqual(['#/inbox/order-4', '#/inbox/next-3'])
    expect(
      addresses.map((address) => {
        return names.includes(address.split('/')[2] ?? '')
      })
    ).toEqual([false, false])
  })
})

describe(shortWorkName.name, () => {
  it("gives a work's name of its handle or of its name, and none of anything else", () => {
    const texts = ['w-12-search-index', 'w-12', 'w-0-x', 'w-12x', 'Q12', undefined]
    expect(texts.map(shortWorkName)).toEqual(['w-12', 'w-12', '', '', '', ''])
  })
})

describe(isWorkPlace.name, () => {
  it("takes w- and a number of up to six digits as a work's page, and nothing else", () => {
    expect(['w-1', 'w-999999', 'w-1000000', 'w-01', 'w-12-x', 'inbox'].map(isWorkPlace)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
    ])
  })
})

describe(questionRowName.name, () => {
  it('names a question by its number, and one of the old shape by its id, said Q', () => {
    const asked = { type: 'awaiting-owner', question: 'Which?', options: ['a'] }
    const numbered = storedEvent('e1', '2026-12-13T10:00:00Z', { ...asked, q: 21 })
    const old = storedEvent('e2', '2026-12-13T10:00:00Z', asked)
    expect([questionRowName(numbered), questionLabel(numbered)]).toEqual(['Q21', 'Q21'])
    expect([questionRowName(old), questionLabel(old)]).toEqual(['e2', 'Q'])
  })
})

describe(placeOfReference.name, () => {
  it('sends Q21 to the Inbox, LAW-4 to Laws and w-12-slug to the work, and nothing for a name that is none', () => {
    expect(placeOfReference('Q21')).toEqual({ place: 'inbox', name: 'Q21' })
    expect(placeOfReference('LAW-4')).toEqual({ place: 'laws', name: 'LAW-4' })
    expect(placeOfReference('w-12-slug')).toEqual({ place: 'w-12', name: '' })
    expect(placeOfReference('Q21x')).toBeUndefined()
  })
})

describe(answerText.name, () => {
  it('joins the option word and the owner words with a comma, or gives either alone', () => {
    const option = { say: 'build', means: 'Build it', isPick: false }
    expect(answerText(option, ' now ')).toBe('build, now')
    expect(answerText({ ...option, say: undefined }, '')).toBe('Build it')
    expect(answerText(undefined, 'only words')).toBe('only words')
  })
})

describe(refusalOf.name, () => {
  it('says who settled it for a 409, the reason of the server for a 400, and that a silence may have written', () => {
    const settled = { at: '2026-12-13T12:00:00Z', by: 'owner', how: 'answered', answer: 'yes' } as const
    const reasonOf = (thrown: unknown) => {
      return refusalOf(thrown, { label: 'Q1', kind: 'answer' }).reason
    }
    expect(reasonOf(new ApiError('x', 409, settled))).toMatch(/^Q1 was settled at \d\d:\d\d by you: "yes"\.$/)
    expect(reasonOf(new ApiError('law is missing.', 400))).toBe('The server said: law is missing.')
    expect(reasonOf(new ApiError('x', 403))).toContain('started again')
    const timedOut = new DOMException('no answer', 'TimeoutError')
    expect(reasonOf(timedOut)).toContain(`no answer in ${REQUEST_TIMEOUT_MS / 1000} s`)
    expect(reasonOf(new TypeError('Failed to fetch'))).toContain('cannot be reached')
  })
})

describe(notLiveWords.name, () => {
  it('says to reload after a restart, and else that nothing is sent until the server is back', () => {
    const lost = { at: now, why: 'gone', said: '' } as const
    expect(notLiveWords({ ...lost, why: 'restarted' })).toContain('reload this page')
    expect(notLiveWords(lost)).toBe('Nothing can be sent until the server is back.')
  })
})

describe(connectionLossWords.name, () => {
  it('says since when the server stopped and what is shown, what it refused, or that it was started again', () => {
    const gone = { at: Date.parse('2026-12-13T11:56:00Z'), why: 'gone', said: '' } as const
    expect(connectionLossWords(gone, '2026-12-13T11:55:00Z', now)).toMatch(
      /^server stopped 4 min ago, shown as of \d\d:\d\d, nothing can be sent$/
    )
    expect(connectionLossWords(gone, undefined, now)).toBe('server stopped 4 min ago, nothing is shown')
    expect(connectionLossWords({ ...gone, why: 'said', said: 'no' }, undefined, now)).toBe('no')
    expect(connectionLossWords({ ...gone, why: 'restarted' }, undefined, now)).toContain('reload this page')
    expect(connectionLossWords(undefined, undefined, now)).toBe('')
  })
})

describe(countOf.name, () => {
  it('puts an s on the noun for none and for more than one, and not for one', () => {
    expect(
      [0, 1, 2].map((n) => {
        return countOf(n, 'file')
      })
    ).toEqual(['0 files', '1 file', '2 files'])
  })
})

describe(lineTotals.name, () => {
  it('adds the lines added and removed of every file, and is none of no file', () => {
    const files = [
      { plus: 3, minus: 1 },
      { plus: 2, minus: 0 },
    ]
    expect([lineTotals(files), lineTotals([])]).toEqual([
      { plus: 5, minus: 1 },
      { plus: 0, minus: 0 },
    ])
  })
})

describe(progressWidth.name, () => {
  it('gives the share of subtasks done as a whole percent, and 0% with no plan', () => {
    expect([progressWidth({ done: 1, all: 3 }), progressWidth({ done: 2, all: 2 })]).toEqual(['33%', '100%'])
    expect(progressWidth(undefined)).toBe('0%')
  })
})

const testItem = (made: Partial<PaletteItem> & Pick<PaletteItem, 'id' | 'kind'>): PaletteItem => {
  return {
    label: '',
    lead: '',
    text: '',
    note: '',
    isOpen: false,
    work: '',
    names: [],
    go: { copy: '' },
    ...made,
  }
}

describe(rankItems.name, () => {
  const items = [
    testItem({ id: 'inside', kind: 'work', text: 'the quiet page', isOpen: true }),
    testItem({ id: 'law', kind: 'law', text: 'quiet now' }),
    testItem({ id: 'exact', kind: 'question', label: 'Q21', names: ['q21', '21'], text: 'quiet' }),
    testItem({ id: 'closed', kind: 'question', text: 'quiet closed' }),
    testItem({ id: 'view', kind: 'event', text: 'quiet event', work: 'w-2' }),
    testItem({ id: 'within', kind: 'question', text: 'unquiet' }),
  ]
  const ranked = (query: string, work = '') => {
    return rankItems(items, query, { work }).map((one) => {
      return one.id
    })
  }

  it('puts an exact name first, then a word at the start of a word, then inside, open before closed', () => {
    expect(ranked('21')).toEqual(['exact'])
    expect(ranked('quiet').join()).toBe('inside,exact,closed,law,view,within')
  })

  it('puts the work in view first among equals, drops an item lacking a word, takes the query as text', () => {
    expect(ranked('quiet', 'w-2').slice(0, 2)).toEqual(['inside', 'view'])
    expect(ranked('quiet closed')).toEqual(['closed'])
    expect([ranked('.*'), ranked('(')]).toEqual([[], []])
  })

  it('offers only the open works and questions for a query with nothing in it', () => {
    expect(ranked('')).toEqual(['inside'])
  })
})

describe(markedParts.name, () => {
  it('cuts a text into the parts where a word stands, joins overlaps, and keeps markup as text', () => {
    const texts = (text: string, words: string[]) => {
      return markedParts(text, words).map((part) => {
        return `${part.isMatch}:${part.text}`
      })
    }
    expect(texts('Build the Builder', ['build']).join()).toBe('true:Build,false: the ,true:Build,false:er')
    expect(texts('abcd', ['ab', 'bc']).join()).toBe('true:abc,false:d')
    expect(texts('<b>', ['b']).join()).toBe('false:<,true:b,false:>')
  })
})

describe(agentRunsOf.name, () => {
  const event = (id: string, minute: number, body: object) => {
    return storedEvent(id, `2026-12-13T10:${String(minute).padStart(2, '0')}:00Z`, body)
  }
  const idsOf = (runs: ReturnType<typeof agentRunsOf>) => {
    return runs.map((run) => {
      return [
        run.dispatched?.id,
        run.joined?.id,
        ...run.reports.map((report) => {
          return report.id
        }),
      ].join()
    })
  }

  it('ties a dispatch to the join after it that kept its description, cut as a join cuts it, or its role', () => {
    const long = `${'x'.repeat(DESCRIPTION_MAX_LENGTH + 10)}  `
    const events = [
      event('d1', 0, { type: 'agent-dispatched', work: 'w', what: long }),
      event('d2', 1, { type: 'agent-dispatched', work: 'w', what: 'build', role: 'builder' }),
      event('j1', 2, {
        type: 'agent-joined',
        work: 'w',
        agent: 'a1',
        role: 'r',
        what: long.trim().slice(0, DESCRIPTION_MAX_LENGTH),
      }),
      event('j2', 3, { type: 'agent-joined', work: 'w', agent: 'a2', role: 'builder' }),
      event('r2', 4, { type: 'agent-reported', work: 'w', agent: 'a2', did: 'built' }),
    ]
    expect(idsOf(agentRunsOf(events))).toEqual(['d1,j1', 'd2,j2,r2'])
  })

  it('answers the oldest dispatch of their kind with the reports of an agent that never joined, and leaves the rest alone', () => {
    const events = [
      event('d1', 0, { type: 'agent-dispatched', what: 'a', kind: 'Plan' }),
      event('d2', 1, { type: 'agent-dispatched', what: 'b', kind: 'Explore' }),
      event('d3', 2, { type: 'agent-dispatched', what: 'c', kind: 'Explore' }),
      event('r1', 3, { type: 'agent-reported', agent: 'a1', did: 'x', kind: 'Explore' }),
      event('r2', 4, { type: 'agent-reported', agent: 'a1', did: 'y', kind: 'Explore' }),
    ]
    expect(idsOf(agentRunsOf(events))).toEqual(['d2,,r1,r2', 'd1,', 'd3,'])
  })
})

describe(agentTitle.name, () => {
  it('says what an agent running does now, else what it did last, else its brief; of a reported one its report', () => {
    const agent = {
      id: 'a1',
      role: 'r',
      what: 'build it',
      joinedAt: '',
      lastSignAt: '2026-12-13T11:00:00Z',
      did: 'built',
      hasBrief: false,
      hasReport: false,
    }
    const factsWith = (live: object) => {
      // The cast holds because agentTitle reads only the activity of the agents
      return { live } as unknown as SiteFacts
    }
    const now = Date.parse(agent.lastSignAt)
    const facts = factsWith({ a1: { doing: { what: 'test' }, did: { what: 'lint' } } })
    expect(agentTitle(agent, facts, now)).toBe('test')
    expect(agentTitle(agent, factsWith({ a1: { did: { what: 'lint' } } }), now)).toBe('Last: lint')
    expect(agentTitle(agent, factsWith({}), now)).toBe('build it')
    expect(agentTitle({ ...agent, reportedAt: agent.lastSignAt }, facts, now)).toBe('built')
  })

  it('should say of an agent that ended that it ended without a report, its last sign and what it was doing', () => {
    const lastSignAt = '2026-12-13T11:00:00Z'
    const agent = {
      id: 'a1',
      role: 'r',
      what: 'build it',
      joinedAt: '2026-12-13T10:00:00Z',
      lastSignAt,
      hasBrief: false,
      hasReport: false,
    }
    const factsWith = (live: object) => {
      // The cast holds because agentTitle reads only the activity of the agents
      return { live } as unknown as SiteFacts
    }
    const now = Date.parse(lastSignAt) + SILENT_END_MS + 1
    const ended = `Ended without a report, its last sign ${whenWords(now, lastSignAt)}`
    // interrupted by the owner in the middle of a call: its row still has `doing`
    const interrupted = factsWith({ a1: { doing: { what: 'test' }, did: { what: 'lint' } } })
    expect(agentTitle(agent, interrupted, now)).toBe(`${ended}: test`)
    expect(agentTitle(agent, factsWith({ a1: { did: { what: 'lint' } } }), now)).toBe(`${ended}: lint`)
    expect(agentTitle(agent, factsWith({}), now)).toBe(`${ended}: build it`)
    expect(agentTitle({ ...agent, what: undefined }, factsWith({}), now)).toBe(ended)
    const aDayLater = now + 24 * 60 * 60_000
    expect(agentTitle(agent, interrupted, aDayLater)).toMatch(/ its last sign \d\d:\d\d yesterday: test$/)
  })
})

describe(nextChipId.name, () => {
  it('gives the chip after the one on, round to the first', () => {
    const chips = [
      { id: '', label: 'All' },
      { id: 'a', label: 'A' },
    ]
    expect([nextChipId(chips, ''), nextChipId(chips, 'a'), nextChipId([], '')]).toEqual(['a', '', undefined])
  })
})

describe(keyLabelOf.name, () => {
  it("writes the first key of an action as the sheet does: a chord's parts, a sequence's steps, a glyph", () => {
    const labels = [
      keyLabelOf('list', 'copy'),
      keyLabelOf('everywhere', 'reset'),
      keyLabelOf('everywhere', 'goInbox'),
      keyLabelOf('form', 'close'),
    ]
    expect(labels).toEqual(['y', 'Shift Alt Home', 'g i', 'Esc'])
  })
})

describe(keyCapsOf.name, () => {
  it('gives a cap for each step of a sequence, and one for a chord, a glyph or a word', () => {
    const caps = [keyCapsOf('everywhere', 'goInbox'), keyCapsOf('list', 'next'), keyCapsOf('list', 'tab')]
    expect(caps).toEqual([['g', 'i'], ['j'], ['Tab']])
  })
})

describe(parseLawFieldsDraft.name, () => {
  it("reads back a law form's draft, and none of what is no JSON or names a severity or enforcer the form has not", () => {
    const draft = { ...emptyLawFields(), law: 'Be kind.', severity: 'COSTLY' }
    expect(parseLawFieldsDraft(JSON.stringify(draft))).toEqual(draft)
    const wrong = [
      { ...draft, severity: 'BAD' },
      { ...draft, by: 'nobody' },
      { ...draft, when: 'x' },
    ]
    expect([
      ...wrong.map((one) => {
        return parseLawFieldsDraft(JSON.stringify(one))
      }),
      parseLawFieldsDraft('{'),
      parseLawFieldsDraft(undefined),
    ]).toEqual([undefined, undefined, undefined, undefined, undefined])
  })
})

describe(shownDids.name, () => {
  const dids = (count: number) => {
    return Array.from({ length: count }, (_, n) => {
      return n + 1
    })
  }

  it('should show none for none, one for one, and all five of five', () => {
    expect(shownDids(dids(0), false)).toEqual([])
    expect(shownDids(dids(1), false)).toEqual([1])
    expect(shownDids(dids(5), false)).toEqual(dids(5))
  })

  it('should show the newest five of six, and all six when all are asked for', () => {
    expect(shownDids(dids(6), false)).toEqual(dids(5))
    expect(shownDids(dids(6), true)).toEqual(dids(6))
    expect(shownDids(dids(0), true)).toEqual([])
  })
})

/** A work with only what the words read: its stage, plan and definition. */
const workWith = (fields: Pick<SiteWork, 'stage'> & Partial<Pick<SiteWork, 'plan' | 'definition'>>): SiteWork => {
  // The cast holds because the words read only these three fields
  return fields as SiteWork
}
const FIRST_SUBTASK = { n: 1, title: 'A', model: 'opus' } as const
const SECOND_SUBTASK = { n: 2, title: 'B', model: 'sonnet', split: 'scope' } as const
const reviewsOf = (claudeReview: boolean, ownerReview: boolean) => {
  return { claudeReview, ownerReview, subtasks: [FIRST_SUBTASK, SECOND_SUBTASK] }
}

describe(stageWords.name, () => {
  it('should say subtask N, its number in the plan, also when the work owns only some subtasks, the words of each other stage, no plan yet or no definition, and nothing once closed', () => {
    const definition = reviewsOf(false, false)
    const words = (stage: SiteWork['stage'], more: Partial<SiteWork> = {}) => {
      return stageWords(workWith({ stage, definition, ...more }))
    }
    expect(words({ kind: 'subtask', subtask: SECOND_SUBTASK })).toBe('subtask 2')
    const ownsTheSecondOnly = { ...definition, subtasks: [SECOND_SUBTASK] }
    expect(words({ kind: 'subtask', subtask: SECOND_SUBTASK }, { definition: ownsTheSecondOnly })).toBe(
      'subtask 2'
    )
    expect(words({ kind: 'plan-approval' })).toBe('your yes to the plan')
    expect(words({ kind: 'review' })).toBe('review')
    expect(words({ kind: 'owner-review' })).toBe('your review')
    expect(words({ kind: 'tests' })).toBe('tests')
    expect(words({ kind: 'ready-to-close' })).toBe('ready to close')
    expect(words({ kind: 'no-definition', problems: ['x'] }, { plan: '.work/p/1-plan.md' })).toBe('no definition')
    expect(words({ kind: 'no-definition', problems: ['x'] })).toBe('no plan yet')
    expect(words({ kind: 'closed' })).toBe('')
  })
})

describe(reviewWords.name, () => {
  it('should say the reviews a definition has, none, and nothing with no definition', () => {
    const words = (claude: boolean, owner: boolean) => {
      return reviewWords(workWith({ stage: { kind: 'tests' }, definition: reviewsOf(claude, owner) }))
    }
    expect([words(true, true), words(true, false), words(false, true), words(false, false)]).toEqual([
      'Claude review and your review',
      'Claude review',
      'your review',
      'none',
    ])
    expect(reviewWords(workWith({ stage: { kind: 'closed' } }))).toBe('')
  })
})

describe(subtaskModelWords.name, () => {
  it('should say the model alone for the first subtask, with its split reason from the second on, and nothing for a subtask with no model', () => {
    // The cast holds because the words read only the model and the split reason
    const subtask = (fields: object) => {
      return fields as SiteSubtask
    }
    expect(subtaskModelWords(subtask({ model: 'opus' }))).toBe('opus')
    expect(subtaskModelWords(subtask({ model: 'sonnet', split: 'scope' }))).toBe('sonnet, split: scope')
    expect(subtaskModelWords(subtask({ model: 'haiku', split: 'model' }))).toBe('haiku, split: model')
    expect(subtaskModelWords(subtask({ split: 'model' }))).toBe('')
    expect(subtaskModelWords(subtask({}))).toBe('')
  })
})
