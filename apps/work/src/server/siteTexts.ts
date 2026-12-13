/**
 * The texts the console asks for one at a time, `/api/site` naming them: a paper's, an agent's brief and report, and
 * where words are found (Ctrl K). Each is given as text and as HTML made by ./markdownHtml.ts; the HTML of a text never
 * gets HTML of its own through.
 *
 * Finding is bounded: the words are plain text (no pattern is built of them), `QUERY_LEAST` to `QUERY_MOST`
 * characters; at most `PAPERS_MOST` papers are read, each by the rule `/api/paper` serves it by;
 * at most `HITS_MOST` hits, each line cut to `LINE_MOST` characters.
 */
import type { ReferenceTargets } from './markdownHtml'
import type { ListedPaper } from './paperReading'
import type { RunGit } from '../git/runGit'
import type { SiteAgentTexts } from './siteFacts'
import type { SiteFound } from './siteFacts'
import type { SiteHit } from './siteFacts'
import type { SitePaperText } from './siteFacts'
import type { SiteText } from './siteFacts'
import type { WorkEvent } from '../events/workEvent'
import type { WorkPiece } from '../pieces/pieces'
import { markdownHtml } from './markdownHtml'
import { agentsOfPiece } from '../agents/agentStatus'
import { readCommitsByPiece } from '../pieces/commits'
import { filesOfCommits } from '../pieces/commits'
import { listedPapers } from './paperReading'
import { paperHtml } from './markdownHtml'
import path from 'node:path'
import { piecesOf } from '../pieces/pieces'
import { readAgentTexts } from '../database/agentTextsTable'
import { readAllAgentActivity } from '../database/liveTable'
import { readEvents } from '../database/eventsTable'
import { readLawBook } from '../laws/lawBookFile'
import { questionName } from '../events/questions'
import { readPaper } from './paperReading'
import { readPaperFile } from '../pieces/papers'
import { shownPiece } from '../pieces/papers'
import { withoutLongClosed } from '../events/eventRetention'

const QUERY_LEAST = 2
const QUERY_MOST = 200
const PAPERS_MOST = 100
const HITS_MOST = 30
const LINE_MOST = 160
/** How much of a long line is kept before the hit. */
const LINE_BEFORE = 60
/** The longest an agent's ID is taken to be. */
const ID_MOST = 100

type How = { readonly run: RunGit; readonly now: number }

/** The events and the pieces of this week, as `/api/site` gives them. */
function eventsAndPiecesOfWeek(mainCheckout: string, how: How): { events: WorkEvent[]; pieces: WorkPiece[] } {
  const events = withoutLongClosed(readEvents(mainCheckout), how.now)
  const pieces = piecesOf(events).map((piece) => {
    return shownPiece(mainCheckout, piece, how.run)
  })
  return { events, pieces }
}

/** What a text may name: the questions, the laws and the pieces of this week. */
function referenceTargetsOf(
  mainCheckout: string,
  week: ReturnType<typeof eventsAndPiecesOfWeek>
): ReferenceTargets {
  const questions = week.events.flatMap((event) => {
    const name = event.type === 'awaiting-owner' ? questionName(event) : undefined
    return name === undefined ? [] : [name]
  })
  const laws = readLawBook(mainCheckout).laws.map((law) => {
    return `LAW-${law.number}`
  })
  const handles = week.pieces.map((piece) => {
    return piece.handle
  })
  return {
    ids: new Set([...questions, ...laws, ...handles]),
    pieces: new Map(
      week.pieces.map((piece) => {
        return [piece.number, piece.handle]
      })
    ),
  }
}

/** A paper's text, by the path `/api/site` lists it at. */
export function paperTextAndHtml(mainCheckout: string, asked: string, how: How): SitePaperText {
  const week = eventsAndPiecesOfWeek(mainCheckout, how)
  const { pieces } = week
  const text = readPaper(mainCheckout, asked, {
    listed: listedPapers(mainCheckout, pieces, how.run),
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
  const kept = id.length > ID_MOST ? undefined : readAgentTexts(mainCheckout, id)
  if (!kept) {
    throw new Error('no brief or report is kept of an agent of this ID')
  }
  const targets = referenceTargetsOf(mainCheckout, eventsAndPiecesOfWeek(mainCheckout, how))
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

/** The words searched for, as they are compared. Throws when they are too few or too many. */
function checkedSearchWords(query: string): string {
  const words = query.trim().toLowerCase()
  if (words.length < QUERY_LEAST || words.length > QUERY_MOST) {
    throw new Error(`the words searched for are ${QUERY_LEAST} to ${QUERY_MOST} characters`)
  }
  return words
}

/** A line cut to `LINE_MOST` characters around the hit at `at`. */
function cutAround(line: string, at: number): string {
  if (line.length <= LINE_MOST) {
    return line
  }
  const start = Math.max(0, Math.min(at - LINE_BEFORE, line.length - LINE_MOST))
  const cut = line.slice(start, start + LINE_MOST)
  return `${start > 0 ? '...' : ''}${cut}${start + LINE_MOST < line.length ? '...' : ''}`
}

/** The lines of a paper the words are in. */
function hitsInPaper(paper: ListedPaper, text: string, words: string): SiteHit[] {
  return text.split(/\r?\n/).flatMap((line, index) => {
    const at = line.toLowerCase().indexOf(words)
    return at === -1
      ? []
      : [{ path: paper.path, work: paper.work, line: { n: index + 1, text: cutAround(line, at) } }]
  })
}

/** The files the commits of each piece and the agents of the pieces changed, each once with its piece. */
function changedFilesOfWeek(
  mainCheckout: string,
  week: ReturnType<typeof eventsAndPiecesOfWeek>,
  run: RunGit
): SiteHit[] {
  const commits = readCommitsByPiece(mainCheckout, week.pieces, run)
  const ofCommits = week.pieces.flatMap((piece) => {
    return filesOfCommits(commits.get(piece.handle) ?? []).map((file) => {
      return { path: file, work: piece.handle }
    })
  })
  const workOfAgent = new Map(
    week.pieces.flatMap((piece) => {
      return agentsOfPiece(week.events, piece.handle).map((agent) => {
        return [agent.id, piece.handle] as const
      })
    })
  )
  const ofAgents = Object.entries(readAllAgentActivity(mainCheckout)).flatMap(([agent, entry]) => {
    const work = workOfAgent.get(agent)
    return entry.files.map((file) => {
      return { path: file.path, ...(work ? { work } : {}) }
    })
  })
  const seen = new Set<string>()
  return [...ofCommits, ...ofAgents].filter((file) => {
    const key = `${file.work ?? ''} ${file.path}`
    return seen.has(key) ? false : Boolean(seen.add(key))
  })
}

/** Where the words of `query` are: in the papers of the newest pieces first, then in the paths of changed files. */
export function findText(mainCheckout: string, query: string, how: How): SiteFound {
  const words = checkedSearchWords(query)
  const week = eventsAndPiecesOfWeek(mainCheckout, how)
  const listed = listedPapers(mainCheckout, [...week.pieces].reverse(), how.run)
  const hits: SiteHit[] = []
  for (const paper of listed.slice(0, PAPERS_MOST)) {
    const read = readPaperFile(mainCheckout, paper.path, { folder: paper.folder, run: how.run })
    hits.push(...('text' in read ? hitsInPaper(paper, read.text, words) : []))
    if (hits.length > HITS_MOST) {
      return { hits: hits.slice(0, HITS_MOST), more: true }
    }
  }
  const files = changedFilesOfWeek(mainCheckout, week, how.run).filter((file) => {
    return file.path.toLowerCase().includes(words)
  })
  hits.push(...files)
  return { hits: hits.slice(0, HITS_MOST), more: hits.length > HITS_MOST || listed.length > PAPERS_MOST }
}
