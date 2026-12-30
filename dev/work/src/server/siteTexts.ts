/**
 * The texts the console asks for one at a time, `/api/site` naming them: a paper's, an agent's brief and report, and
 * where words are found (Ctrl K). Each is given as text and as HTML made by ./markdownHtml.ts; the HTML of a text never
 * gets HTML of its own through.
 *
 * Searching is bounded: the phrase is plain text (no pattern is built of it), `SEARCH_QUERY_MIN_LENGTH` to
 * `SEARCH_QUERY_MAX_LENGTH` characters; at most `SEARCH_PAPERS_MAX` papers are read, each by the rule `/api/paper`
 * serves it by; at most `SEARCH_HITS_MAX` hits, each line cut to `HIT_LINE_MAX_LENGTH` characters.
 */
import type { ReferenceTargets } from './markdownHtml'
import type { ListedPaper } from './paperReading'
import type { RunGit } from '../git/runGit'
import type { SiteAgentTexts } from './siteFacts'
import type { SiteFound } from './siteFacts'
import type { SiteHit } from './siteFacts'
import type { SitePaperText } from './siteFacts'
import type { SiteText } from './siteFacts'
import { markdownHtml } from './markdownHtml'
import { agentsOf } from '../agents/agentStatus'
import { commitsByHandle } from '../works/commits'
import { readCommits } from '../works/commits'
import { filesOfCommits } from '../works/commits'
import { listedPapers } from './paperReading'
import { paperHtml } from './markdownHtml'
import path from 'node:path'
import { readAgentTexts } from '../database/agentTextsTable'
import { readAllAgentActivity } from '../database/liveTable'
import { readLawBook } from '../laws/lawBookFile'
import { questionName } from '../events/questions'
import { readPaper } from './paperReading'
import { readPaperFile } from '../works/paperJudging'
import type { ShownWeek } from '../works/shownWeek'
import type { WorkOrTask } from '../works/workOrTask'
import { shownWeek } from '../works/shownWeek'

const SEARCH_QUERY_MIN_LENGTH = 2
const SEARCH_QUERY_MAX_LENGTH = 200
const SEARCH_PAPERS_MAX = 100
const SEARCH_HITS_MAX = 30
const HIT_LINE_MAX_LENGTH = 160
/** How much of a long line is kept before the hit. */
const HIT_LINE_CONTEXT_BEFORE = 60
/** The longest an agent's ID is taken to be. */
const AGENT_ID_MAX_LENGTH = 100

type How = { readonly run: RunGit; readonly now: number }

/** What a text may name: the questions, the laws, and the works and tasks of this week. */
function referenceTargetsOf(mainCheckout: string, week: ShownWeek): ReferenceTargets {
  const questions = week.events.flatMap((event) => {
    const name = event.type === 'awaiting-owner' ? questionName(event) : undefined
    return name === undefined ? [] : [name]
  })
  const laws = readLawBook(mainCheckout).laws.map((law) => {
    return `LAW-${law.number}`
  })
  const items = [...week.works, ...week.tasks]
  const handles = items.map((item) => {
    return item.handle
  })
  const handlesByNumber = (kind: WorkOrTask['kind']) => {
    return new Map(
      items.flatMap((item) => {
        return item.kind === kind ? [[item.number, item.handle] as const] : []
      })
    )
  }
  return {
    ids: new Set([...questions, ...laws, ...handles]),
    works: handlesByNumber('work'),
    tasks: handlesByNumber('task'),
  }
}

/** A paper's text, by the path `/api/site` lists it at. */
export function paperTextAndHtml(mainCheckout: string, asked: string, how: How): SitePaperText {
  const week = shownWeek(mainCheckout, how.now)
  const text = readPaper(mainCheckout, asked, {
    listed: listedPapers(mainCheckout, [...week.works, ...week.tasks], how.run),
    run: how.run,
  })
  return { path: asked, text, html: paperHtml(path.basename(asked), text, referenceTargetsOf(mainCheckout, week)) }
}

/**
 * An agent's brief and report, by its ID.
 *
 * @throws {Error} When none is kept of an agent of that ID.
 */
export function agentTextsAndHtml(mainCheckout: string, id: string, how: How): SiteAgentTexts {
  const kept = id.length > AGENT_ID_MAX_LENGTH ? undefined : readAgentTexts(mainCheckout, id)
  if (!kept) {
    throw new Error('no brief or report is kept of an agent of this ID')
  }
  const targets = referenceTargetsOf(mainCheckout, shownWeek(mainCheckout, how.now))
  const asHtml = (text: string): SiteText => {
    return { text, html: markdownHtml(text, targets) }
  }
  return {
    id,
    ...(kept.brief === undefined ? {} : { brief: asHtml(kept.brief) }),
    ...(kept.report === undefined ? {} : { report: asHtml(kept.report) }),
    at: kept.at,
  }
}

/** The phrase searched for, as it is compared. Throws when it is too short or too long. */
function checkedSearchPhrase(query: string): string {
  const phrase = query.trim().toLowerCase()
  if (phrase.length < SEARCH_QUERY_MIN_LENGTH || phrase.length > SEARCH_QUERY_MAX_LENGTH) {
    throw new Error(
      `the words searched for are ${SEARCH_QUERY_MIN_LENGTH} to ${SEARCH_QUERY_MAX_LENGTH} characters`
    )
  }
  return phrase
}

/** A line cut to `HIT_LINE_MAX_LENGTH` characters around the hit at `at`. */
function cutAround(line: string, at: number): string {
  if (line.length <= HIT_LINE_MAX_LENGTH) {
    return line
  }
  const start = Math.max(0, Math.min(at - HIT_LINE_CONTEXT_BEFORE, line.length - HIT_LINE_MAX_LENGTH))
  const cut = line.slice(start, start + HIT_LINE_MAX_LENGTH)
  return `${start > 0 ? '...' : ''}${cut}${start + HIT_LINE_MAX_LENGTH < line.length ? '...' : ''}`
}

/** The field of a hit that names the work or the task it is of. */
function ownerOfHit(of: {
  readonly kind: WorkOrTask['kind']
  readonly handle: string
}): Pick<SiteHit, 'work' | 'task'> {
  return of.kind === 'work' ? { work: of.handle } : { task: of.handle }
}

/** The lines of a paper the phrase is in. */
function hitsInPaper(paper: ListedPaper, text: string, phrase: string): SiteHit[] {
  return text.split(/\r?\n/).flatMap((line, index) => {
    const at = line.toLowerCase().indexOf(phrase)
    return at === -1
      ? []
      : [{ path: paper.path, ...ownerOfHit(paper), line: { n: index + 1, text: cutAround(line, at) } }]
  })
}

/** The files the commits of each work and task and the agents of them changed, each once with its work or task. */
function changedFilesOfWeek(mainCheckout: string, week: ShownWeek, run: RunGit): SiteHit[] {
  const items = [...week.works, ...week.tasks]
  const commits = commitsByHandle(readCommits(mainCheckout, items, run))
  const ofCommits = items.flatMap((item) => {
    return filesOfCommits(commits.get(item.handle) ?? []).map((file) => {
      return { path: file, ...ownerOfHit(item) }
    })
  })
  const ownerOfAgent = new Map(
    items.flatMap((item) => {
      return agentsOf(week.events, item.handle).map((agent) => {
        return [agent.id, ownerOfHit(item)] as const
      })
    })
  )
  const ofAgents = Object.entries(readAllAgentActivity(mainCheckout)).flatMap(([agent, activity]) => {
    const owner = ownerOfAgent.get(agent)
    return activity.files.map((file) => {
      return { path: file.path, ...owner }
    })
  })
  const byOwnerAndPath = new Map<string, SiteHit>()
  for (const file of [...ofCommits, ...ofAgents]) {
    const key = `${file.work ?? ''} ${file.task ?? ''} ${file.path}`
    if (!byOwnerAndPath.has(key)) {
      byOwnerAndPath.set(key, file)
    }
  }
  return [...byOwnerAndPath.values()]
}

/** Where the phrase of `query` is: in the papers of the newest works and tasks first, then in the paths of changed files. */
export function searchPapersAndChangedFiles(mainCheckout: string, query: string, how: How): SiteFound {
  const phrase = checkedSearchPhrase(query)
  const week = shownWeek(mainCheckout, how.now)
  const listed = listedPapers(mainCheckout, [...week.works, ...week.tasks].reverse(), how.run)
  const hits: SiteHit[] = []
  for (const paper of listed.slice(0, SEARCH_PAPERS_MAX)) {
    const read = readPaperFile(mainCheckout, paper.path, { folder: paper.folder, run: how.run })
    hits.push(...('text' in read ? hitsInPaper(paper, read.text, phrase) : []))
    if (hits.length > SEARCH_HITS_MAX) {
      return { hits: hits.slice(0, SEARCH_HITS_MAX), more: true }
    }
  }
  const files = changedFilesOfWeek(mainCheckout, week, how.run).filter((file) => {
    return file.path.toLowerCase().includes(phrase)
  })
  hits.push(...files)
  return {
    hits: hits.slice(0, SEARCH_HITS_MAX),
    more: hits.length > SEARCH_HITS_MAX || listed.length > SEARCH_PAPERS_MAX,
  }
}
