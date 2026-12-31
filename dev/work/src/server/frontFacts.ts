import { isGitFailure } from '../git/isGitFailure'
import { toError } from '@bemoje/fn/toError'
import type { ReadGit } from '../git/readGit'
import { WORK_STEP_BOUNDS } from '@bemoje/devkit/src/repo/config/WORK_STEP_BOUNDS'
import { shaOfRef } from './stamps'
import type { RowPlacing } from '../status/workRowOrder'
import type { SiteFront } from './siteTypes'
import type { SiteFrontAgent } from './siteTypes'
import type { SiteHow } from './siteParts'
import type { SiteItemParts } from './siteParts'
import type { SiteLawMatter } from './siteTypes'
import type { SiteLink } from './siteTypes'
import type { SiteQuestion } from './siteTypes'
import type { SiteSources } from './siteParts'
import type { SiteWorkRow } from './siteTypes'
import { DEV_REF } from '../git/branches'
import { ORIGIN_DEV_REF } from '../git/branches'
import { compareWorkRows } from '../status/workRowOrder'
import { hasWorktreeToRead } from '../works/workFiles'
import { readCommitChanges } from '../works/workFiles'
import { isDoneToday } from '../status/workRowOrder'
import { isLeftOpen } from './siteParts'
import { isOfKind } from './siteParts'
import { isOfMainCheckout } from './siteParts'
import { itemOf } from './siteParts'
import { questionName } from '../events/questions'
import { runningAgentsOf } from './siteParts'
import { shortNameOf } from '../works/workNames'
import { siteGateOf } from './siteParts'
import { siteItemOf } from './siteParts'
import { siteLeftOpenOf } from './siteParts'
import { siteQuestionOf } from './siteParts'
import { siteSaidOf } from './siteParts'
import { siteSourcesOf } from './siteParts'
import { subtaskOfRole } from '../works/subtaskOrder'

// The most of what is not pushed, and of the notes and decisions of no work,
// that the page is given
const COMMITS_SHOWN = 20
const SAID_SHOWN = 100

// A row with where it goes, and, of a work or a task, what it was made of
type PlacedRow = RowPlacing & { readonly row: SiteWorkRow; readonly item?: SiteItemParts }

/** Everything the front page shows of the main checkout, gathered now. */
export async function frontFacts(mainCheckout: string, how: SiteHow): Promise<SiteFront> {
  // Read while the status is gathered
  const notPushedRead = notPushedIn(mainCheckout, how)
  const sources = await siteSourcesOf(mainCheckout, how, (work) => {
    return !work.closed
  })
  const [ofItems, notPushed] = await Promise.all([itemRows(sources), notPushedRead])
  const rows = [...ofItems, ...queuedRows(sources), ...specRows(sources)].toSorted(compareWorkRows)
  return {
    madeAt: sources.facts.madeAt,
    questions: openQuestions(sources),
    works: rows.map(({ row }) => {
      return row
    }),
    agents: frontAgents(rows, sources),
    stepBounds: WORK_STEP_BOUNDS,
    notPushed,
    gates: sources.gates
      .filter(({ run }) => {
        return isOfMainCheckout(run, mainCheckout)
      })
      .map(siteGateOf),
    leftOpen: sources.open.filter(isLeftOpen).map((event) => {
      return siteLeftOpenOf(event, sources)
    }),
    said: saidOfNoWork(sources),
    laws: lawMatters(sources),
  }
}

// The open works and tasks, and those closed today
async function itemRows(sources: SiteSources): Promise<PlacedRow[]> {
  const shown = [...sources.facts.works, ...sources.facts.tasks].filter((status) => {
    const { closed } = itemOf(status)
    return !closed || isDoneToday(closed.at, sources.now)
  })
  // At once, so that the files of those with no worktree cost one call of git
  const fromCommits = shown.filter((status) => {
    return !hasWorktreeToRead(sources.mainCheckout, itemOf(status))
  })
  await readCommitChanges(
    fromCommits.flatMap((status) => {
      return status.commits
    }),
    sources.mainCheckout,
    sources.reading.readGit
  )
  // Each worktree is read while the others are
  return Promise.all(
    shown.map(async (status): Promise<PlacedRow> => {
      const item = await siteItemOf(status, sources)
      const { openedAt, closed, kind } = itemOf(status)
      const group = closed ? 'done' : status.hold ? 'next' : 'running'
      return { group, kind, since: closed?.at ?? openedAt, item, row: { ...item.row, group } }
    })
  )
}

function queuedRows(sources: SiteSources): PlacedRow[] {
  return sources.facts.queued.map((item) => {
    const { handle, title, start, queuedAt, startAskedAt, startedAt } = item
    const isAt = {
      at: 'queue',
      start,
      ...(startAskedAt ? { startAskedAt } : {}),
      ...(startedAt ? { startedAt } : {}),
    } as const
    const changedAt = [queuedAt, startAskedAt ?? '', startedAt ?? ''].toSorted().at(-1) ?? queuedAt
    const name = shortNameOf(handle)
    return nextRow({ kind: 'queued', name, handle, title: sources.html.title(title), isAt, changedAt }, queuedAt)
  })
}

// A row of what is no work or task yet: it is up next
function nextRow(
  row: Pick<SiteWorkRow, 'kind' | 'name' | 'handle' | 'title' | 'isAt' | 'changedAt'> & {
    kind: 'queued' | 'spec'
  },
  since: string
): PlacedRow {
  const none = { waitsOn: [], isBlocked: false, agentCount: 0, fileCount: 0 }
  return { group: 'next', kind: row.kind, since, row: { ...row, ...none, group: 'next' } }
}

function specRows(sources: SiteSources): PlacedRow[] {
  return sources.facts.specs.map(({ path, title, writtenAt }) => {
    const row = { kind: 'spec', name: path, title: sources.html.title(title) } as const
    return nextRow({ ...row, isAt: { at: 'spec' }, changedAt: writtenAt }, writtenAt)
  })
}

// What holds work up first, then the oldest first
function openQuestions(sources: SiteSources): SiteQuestion[] {
  return sources.open
    .filter(isOfKind('awaiting-owner'))
    .map((asked) => {
      return siteQuestionOf(asked, sources)
    })
    .toSorted((one, other) => {
      return Number(!one.holdsUp) - Number(!other.holdsUp) || one.askedAt.localeCompare(other.askedAt)
    })
}

// Those of works first, in the order of their rows, then the lookups
function frontAgents(rows: readonly PlacedRow[], sources: SiteSources): SiteFrontAgent[] {
  const ofItems = rows.flatMap(({ item }) => {
    return item ? agentsOfItem(item, sources) : []
  })
  const lookups = runningAgentsOf(sources.facts.lookups, { isLookup: true }).running.map((agent) => {
    return { ...agent, ...(agent.what ? { doing: sources.html.title(agent.what) } : {}) }
  })
  return [...ofItems, ...lookups]
}

function agentsOfItem({ status, row, running }: SiteItemParts, sources: SiteSources): SiteFrontAgent[] {
  return running.map((agent) => {
    const role = status.agents.find((one) => {
      return one.id === agent.id
    })?.role
    const named = role === undefined ? undefined : subtaskOfRole(role)
    const subtask =
      'work' in status && named?.kind === 'subtask'
        ? status.subtasks.find((one) => {
            return one.n === named.n
          })
        : undefined
    const work: SiteLink = {
      name: row.name,
      title: row.title,
      address: subtask ? `${row.name}/subtask-${subtask.n}` : row.name,
    }
    const doing = subtask?.title ?? role
    return { ...agent, work, ...(doing ? { doing: sources.html.title(doing) } : {}) }
  })
}

// Against the dev of the origin as last fetched; read again when one of the two
// has moved
function notPushedIn(mainCheckout: string, { memory, readGit }: SiteHow): Promise<SiteFront['notPushed']> {
  const stamp = `${shaOfRef(mainCheckout, DEV_REF)} ${shaOfRef(mainCheckout, ORIGIN_DEV_REF)}`
  return memory.recall('not pushed', stamp, () => {
    return readNotPushed(mainCheckout, readGit)
  })
}

async function readNotPushed(mainCheckout: string, ask: ReadGit): Promise<SiteFront['notPushed']> {
  const unknown = { head: '', count: 0, commits: [], isKnown: false }
  let head: string
  try {
    head = (await ask(['rev-parse', '--verify', DEV_REF], mainCheckout)).trim()
  } catch (error) {
    if (!isGitFailure(error)) {
      throw toError(error)
    }
    return unknown
  }
  try {
    const range = `${ORIGIN_DEV_REF}..${DEV_REF}`
    const lines = (await ask(['log', '--no-color', '--format=%H%x1f%s', range, '--'], mainCheckout))
      .split(/\r?\n/)
      .filter(Boolean)
    const commits = lines.slice(0, COMMITS_SHOWN).map((line) => {
      const [sha = '', subject = ''] = line.split('\u001f')
      return { sha, subject }
    })
    return { head, count: lines.length, commits, isKnown: true }
  } catch (error) {
    if (!isGitFailure(error)) {
      throw toError(error)
    }
    return { ...unknown, head }
  }
}

function saidOfNoWork(sources: SiteSources): SiteFront['said'] {
  const said = sources.facts.events.filter(isOfKind('note', 'decision')).filter((event) => {
    return event.work === undefined && event.task === undefined
  })
  const count = (type: 'note' | 'decision') => {
    return said.filter((event) => {
      return event.type === type
    }).length
  }
  return {
    notes: count('note'),
    decisions: count('decision'),
    newest: said
      .toReversed()
      .slice(0, SAID_SHOWN)
      .map((event) => {
        return siteSaidOf(event, sources)
      }),
  }
}

function lawMatters(sources: SiteSources): SiteLawMatter[] {
  const { text } = sources.html
  return sources.open.filter(isOfKind('law-proposal', 'law-doubted', 'law-broken')).map((event): SiteLawMatter => {
    const { id, at } = event
    const common = { id, at, ...(event.law === undefined ? {} : { law: lawLink(event.law, sources) }) }
    if (event.type === 'law-doubted') {
      return { ...common, kind: 'doubt', missing: text(event.missing) }
    }
    if (event.type === 'law-broken') {
      return { ...common, kind: 'breach', what: text(event.what), done: text(event.done) }
    }
    return {
      ...common,
      kind: 'proposal',
      name: questionName(event) ?? id,
      change: event.change,
      text: text(event.text),
      reason: text(event.reason),
    }
  })
}

// A law by its number, when the book has it
function lawLink(number: number, sources: SiteSources): SiteLink {
  const name = `LAW-${number}`
  const law = sources.facts.laws.find((one) => {
    return one.number === number
  })
  return { name, ...(law ? { title: sources.html.title(law.law) } : {}), address: `laws/${name}` }
}
