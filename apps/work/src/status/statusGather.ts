/**
 * Everything there is about the work, gathered once: the events, each piece of work with
 * its papers, its commits and its plan's tasks, its agents, and the citations of laws that do not stand. ./statusText.ts
 * makes it into `.work/status.md` (./statusViews.ts runs it), ../server/siteFacts.ts into what the console shows.
 *
 * - A piece's commits are those whose message names it (`Work: <handle>`), on any branch.
 * - An agent is at work while an `agent-joined` of it has no `agent-reported` after it, or when the hook around its
 *   tool calls saw it at work after its last report (the table `live`, ../database/liveTable.ts): it was sent on, and no event
 *   says so.
 * - A piece's last news is the newest of its events and of its commits.
 */
import type { Law } from '../laws/Law'
import type { RunGit } from '../git/runGit'
import { TASK_LOG_ARGS } from '../pieces/taskState'
import type { TaskCommit } from '../pieces/taskState'
import type { TaskRow } from '../pieces/taskState'
import type { WorkEvent } from '../events/workEvent'
import type { WorkPiece } from '../pieces/pieces'
import { commitsOf } from '../pieces/taskState'
import { commitsWithNoTask } from '../pieces/taskState'
import { designAndPlanOf } from '../pieces/pieceFiles'
import fs from 'node:fs'
import { paperCitationProblems } from '../laws/lawCitations'
import path from 'node:path'
import { piecesOf } from '../pieces/pieces'
import { planTaskRows } from '../pieces/taskState'
import { planTasks } from '../pieces/planTasks'
import { readEvents } from '../database/eventsTable'
import { readAgentActivity } from '../database/liveTable'
import { isHidden } from '../pieces/paperPaths'
import { readPaperFile } from '../pieces/paperPaths'
import { shownPiece } from '../pieces/paperPaths'
import { withPlacedTasks } from '../pieces/taskState'
import { withoutLongClosed } from '../events/eventRetention'

/**
 * A sign of life this long after an agent's last report is its own work again: it was sent on (or woken by its own
 * background work) after it stopped. Less is the last tool call's hook landing after the report: they run async.
 */
const RESUMED_AFTER_MS = 2 * 60_000
/** An agent dispatched with no piece is counted this long after its dispatch. */
const NO_PIECE_COUNTED_MS = 24 * 60 * 60_000

/** A paper of a piece that is not hidden (../pieces/paperPaths.ts). */
export type StatusPaper = {
  readonly name: string
  /** From the main checkout. */
  readonly path: string
  /** None when it cannot be read: too large, not text, not there. */
  readonly text?: string
  /** None when it is not there. */
  readonly bytes?: number
}

export type AgentStatus = {
  readonly id: string
  readonly role: string
  /** What it was sent to do: the description of its dispatch. */
  readonly what?: string
  readonly reported: boolean
  readonly joinedAt: string
  readonly reportedAt?: string
  /** What it reported: the first of its last message. */
  readonly did?: string
}

export type PieceStatus = {
  readonly piece: WorkPiece
  readonly agents: readonly AgentStatus[]
  readonly tasks: readonly TaskRow[]
  /** The commits that name it, newest first, with the task a `commit-placed` gives one. */
  readonly commits: readonly TaskCommit[]
  /** Those of them that should name a task of its plan and do not. */
  readonly commitsWithNoTask: readonly TaskCommit[]
  /** Its design, its plan and every file of its folder, newest first. */
  readonly papers: readonly StatusPaper[]
  /** When the newest thing known about it came in: an event of it, a commit that names it. */
  readonly newsAt: string
  /** The files its commits changed, each once (a merge's are left out). */
  readonly files: readonly string[]
}

export type StatusFacts = {
  readonly madeAt: string
  /** The main checkout, absolute, with `/`: what a file's link is built on. */
  readonly root: string
  /** The repository on GitHub, `owner/name`, when the origin says it. */
  readonly repo?: string
  readonly laws: readonly Law[]
  readonly events: readonly WorkEvent[]
  readonly pieces: readonly PieceStatus[]
  /** The dispatches of agents with no piece of work that may still be at work. */
  readonly agentsWithNoWork: readonly WorkEvent[]
  /** Citations, in the papers of the open pieces, of a law that does not stand. */
  readonly staleCitations: readonly string[]
}

/** The repository on GitHub as the origin's address names it, `owner/name`. */
function repoOf(main: string, run: RunGit): string | undefined {
  try {
    const url = run(['remote', 'get-url', 'origin'], main).trim()
    return /github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?$/.exec(url)?.[1]
  } catch {
    return undefined
  }
}

/** The files under a piece's folder, from the main checkout with `/`, the newest name first; none when it is not there. */
function filesOfFolder(main: string, folder: string): string[] {
  const dir = path.join(main, folder)
  if (!fs.existsSync(dir)) {
    return []
  }
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => {
      return entry.isFile()
    })
    .map((entry) => {
      return path.relative(main, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/')
    })
    .sort((a, b) => {
      return path.basename(b).localeCompare(path.basename(a))
    })
}

/** The paths a piece's papers may be at: its design and its plan, then the files of its folder. */
export function paperPathsOf(main: string, piece: WorkPiece): string[] {
  const named = [piece.design, piece.plan].filter((file) => {
    return file !== undefined
  })
  return [...new Set([...named, ...filesOfFolder(main, piece.folder)])]
}

/** A piece's papers: its design and its plan, then the files of its folder; none that is hidden. */
function papersOf(main: string, piece: WorkPiece, run: RunGit): StatusPaper[] {
  return paperPathsOf(main, piece).flatMap((file) => {
    const paper = readPaperFile(main, file, { folder: piece.folder, run })
    if (isHidden(paper)) {
      return []
    }
    return [
      {
        name: path.basename(file),
        path: file,
        ...('text' in paper ? { text: paper.text } : {}),
        ...(paper.bytes === undefined ? {} : { bytes: paper.bytes }),
      },
    ]
  })
}

/**
 * The agents of a piece, by its `agent-joined` events, each reported when an `agent-reported` of it came and it shows
 * no sign of life since (`liveAt`: when the hook around its tool calls last wrote its entry). Its report is its last:
 * an agent that stops while it waits on work of its own reports at every stop. With no `handle`, the agents of no piece.
 */
export function agentsOf(
  events: readonly WorkEvent[],
  handle: string | undefined,
  liveAt: (agent: string) => string | undefined = () => {
    return
  }
): AgentStatus[] {
  return events.flatMap((event) => {
    if (event.type !== 'agent-joined' || event.work !== handle || !event.agent) {
      return []
    }
    // Anywhere in the events: a foreground agent's PostToolUse (agent-joined) comes after its SubagentStop
    const report = events.findLast((other) => {
      return other.type === 'agent-reported' && other.agent === event.agent
    })
    const live = liveAt(event.agent)
    const isSentOn =
      report !== undefined && live !== undefined && Date.parse(live) - Date.parse(report.at) > RESUMED_AFTER_MS
    return [
      {
        id: event.agent,
        role: event.role,
        ...(event.what ? { what: event.what } : {}),
        reported: report !== undefined && !isSentOn,
        joinedAt: event.at,
        ...(report?.type === 'agent-reported' ? { reportedAt: report.at, did: report.did } : {}),
      },
    ]
  })
}

/**
 * The dispatches of agents with no piece of work that may still be at work: younger than a day, and not answered by a
 * report. A dispatch is recorded before its agent has an ID, so a report answers the oldest dispatch before it that
 * no other report answered and that is of its kind of agent, each agent once.
 */
export function agentsWithNoWorkOf(events: readonly WorkEvent[], now: number): WorkEvent[] {
  const dispatched = events.filter((event) => {
    return event.type === 'agent-dispatched' && !event.work
  })
  const answered = new Set<WorkEvent>()
  const reportedAgents = new Set<string>()
  for (const report of events) {
    if (report.type !== 'agent-reported' || report.work || !report.agent || reportedAgents.has(report.agent)) {
      continue
    }
    reportedAgents.add(report.agent)
    const dispatch = dispatched.find((one) => {
      const isOfItsKind =
        one.type === 'agent-dispatched' && (!one.kind || !report.kind || one.kind === report.kind)
      return !answered.has(one) && one.at <= report.at && isOfItsKind
    })
    if (dispatch) {
      answered.add(dispatch)
    }
  }
  return dispatched.filter((event) => {
    return !answered.has(event) && now - Date.parse(event.at) < NO_PIECE_COUNTED_MS
  })
}

/** The commits that name a piece of work, newest first, by the piece; none when git does not say. */
export function commitsByPiece(
  main: string,
  pieces: readonly WorkPiece[],
  run: RunGit
): Map<string, TaskCommit[]> {
  const byPiece = new Map<string, TaskCommit[]>()
  if (pieces.length === 0) {
    return byPiece
  }
  // ISO texts of one shape sort as times
  const oldest = pieces
    .map((piece) => {
      return piece.openedAt
    })
    .sort()[0]
  let logged: string
  try {
    logged = run([...TASK_LOG_ARGS, '--all', `--since=${oldest}`, '--grep=^Work: w-[0-9]'], main)
  } catch {
    return byPiece
  }
  for (const commit of commitsOf(logged)) {
    if (commit.work) {
      byPiece.set(commit.work, [...(byPiece.get(commit.work) ?? []), commit])
    }
  }
  return byPiece
}

/** The files the commits changed, each once, sorted; a merge changes none of its own. */
export function filesOfCommits(commits: readonly TaskCommit[]): string[] {
  const changed = commits.flatMap((commit) => {
    return commit.merge ? [] : commit.files
  })
  return [...new Set(changed)].sort()
}

/** The tasks of a piece's plan with their state; none when it has no plan that can be read. */
function tasksOf(
  papers: readonly StatusPaper[],
  piece: WorkPiece,
  work: { readonly commits: readonly TaskCommit[]; readonly events: readonly WorkEvent[] },
  rolesAtWork: readonly string[]
) {
  const { plan: planPath } = designAndPlanOf(
    piece,
    papers.map((paper) => {
      return paper.path
    })
  )
  const plan = papers.find((paper) => {
    return paper.path === planPath
  })
  return plan?.text === undefined ? [] : planTaskRows(planTasks(plan.text), piece.tasks, work, rolesAtWork)
}

function pieceStatus(
  main: string,
  piece: WorkPiece,
  known: { readonly events: readonly WorkEvent[]; readonly commits: readonly TaskCommit[]; readonly run: RunGit }
) {
  const { events, run } = known
  const ownEvents = events.filter((event) => {
    return event.work === piece.handle
  })
  const commits = withPlacedTasks(known.commits, ownEvents)
  const agents = agentsOf(events, piece.handle, (agent) => {
    return readAgentActivity(main, agent)?.at
  })
  const papers = papersOf(main, piece, run)
  const rolesAtWork = agents.flatMap((agent) => {
    return agent.reported ? [] : [agent.role]
  })
  const tasks = tasksOf(papers, piece, { commits, events: ownEvents }, rolesAtWork)
  const news = [
    piece.openedAt,
    ...ownEvents.map((event) => {
      return event.at
    }),
    ...commits.map((commit) => {
      return commit.at
    }),
  ]
  return {
    piece,
    agents,
    tasks,
    commits,
    // Only a piece with a plan has tasks for a commit to name
    commitsWithNoTask: tasks.length > 0 ? commitsWithNoTask(commits) : [],
    papers,
    newsAt: news.reduce((a, b) => {
      return b > a ? b : a
    }),
    files: filesOfCommits(commits),
  } satisfies PieceStatus
}

/** Everything there is, gathered once: what the status file and the site are made of. */
export function gatherStatus(
  main: string,
  how: { readonly run: RunGit; readonly laws: readonly Law[]; readonly now?: number }
): StatusFacts {
  const now = how.now ?? Date.now()
  const events = withoutLongClosed(readEvents(main), now)
  const found = piecesOf(events).map((piece) => {
    return shownPiece(main, piece, how.run)
  })
  const commits = commitsByPiece(main, found, how.run)
  const pieces = found.map((piece) => {
    return pieceStatus(main, piece, { events, commits: commits.get(piece.handle) ?? [], run: how.run })
  })
  const repo = repoOf(main, how.run)
  // Not a closed piece's papers: they are history, cited what stood when they were written, and nobody edits them
  const openPapers = pieces.flatMap((one) => {
    return one.piece.closed ? [] : one.papers
  })
  const staleCitations = paperCitationProblems(
    openPapers.flatMap((paper) => {
      return paper.text === undefined ? [] : [{ file: paper.path, text: paper.text }]
    }),
    how.laws
  )
  return {
    madeAt: new Date(now).toISOString(),
    root: path.resolve(main).replaceAll('\\', '/'),
    ...(repo ? { repo } : {}),
    laws: how.laws,
    events,
    pieces,
    agentsWithNoWork: agentsWithNoWorkOf(events, now),
    staleCitations,
  }
}
