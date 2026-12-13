/**
 * Everything there is about the work, gathered once: the events, each piece of work with
 * its papers, its commits and its plan's tasks, its agents, and the citations of laws that do not stand. ./statusText.ts
 * makes it into `.work/status.md` (./statusViews.ts runs it), ../server/siteFacts.ts into what the console shows.
 *
 * - A piece's commits are those whose message names it (`Work: <handle>`), on any branch.
 * - Which of its agents are at work: ../agents/agentStatus.ts.
 * - A piece's last news is the newest of its events and of its commits.
 */
import type { AgentStatus } from '../agents/agentStatus'
import type { Law } from '../laws/lawBook'
import type { RunGit } from '../git/runGit'
import { COMMIT_LOG_ARGS } from '../pieces/commits'
import type { PieceCommit } from '../pieces/commits'
import type { PieceTask } from '../pieces/pieceTasks'
import type { WorkEvent } from '../events/workEvent'
import type { WorkPiece } from '../pieces/pieces'
import { agentsOfPiece } from '../agents/agentStatus'
import { commitsOfLog } from '../pieces/commits'
import { commitsWithNoTask } from '../pieces/commits'
import { designAndPlanOf } from '../pieces/papers'
import { paperPathsOf } from '../pieces/papers'
import { openDispatchesWithNoPiece } from '../agents/agentStatus'
import { paperCitationProblems } from '../laws/lawCitations'
import path from 'node:path'
import { piecesOf } from '../pieces/pieces'
import { pieceTasks } from '../pieces/pieceTasks'
import { planTasks } from '../pieces/planTasks'
import { readEvents } from '../database/eventsTable'
import { readAgentActivity } from '../database/liveTable'
import { isHidden } from '../pieces/papers'
import { readPaperFile } from '../pieces/papers'
import { shownPiece } from '../pieces/papers'
import { withPlacedTasks } from '../pieces/commits'
import { withoutLongClosed } from '../events/eventRetention'

/** A paper of a piece that is not hidden (../pieces/papers.ts). */
export type StatusPaper = {
  readonly name: string
  /** From the main checkout. */
  readonly path: string
  /** None when it cannot be read: too large, not text, not there. */
  readonly text?: string
  /** None when it is not there. */
  readonly bytes?: number
}

export type PieceStatus = {
  readonly piece: WorkPiece
  readonly agents: readonly AgentStatus[]
  readonly tasks: readonly PieceTask[]
  /** The commits that name it, newest first, with the task a `commit-placed` gives one. */
  readonly commits: readonly PieceCommit[]
  /** Those of them that should name a task of its plan and do not. */
  readonly commitsWithNoTask: readonly PieceCommit[]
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

/** The commits that name a piece of work, newest first, by the piece; none when git does not say. */
export function commitsByPiece(
  main: string,
  pieces: readonly WorkPiece[],
  run: RunGit
): Map<string, PieceCommit[]> {
  const byPiece = new Map<string, PieceCommit[]>()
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
    logged = run([...COMMIT_LOG_ARGS, '--all', `--since=${oldest}`, '--grep=^Work: w-[0-9]'], main)
  } catch {
    return byPiece
  }
  for (const commit of commitsOfLog(logged)) {
    if (commit.work) {
      byPiece.set(commit.work, [...(byPiece.get(commit.work) ?? []), commit])
    }
  }
  return byPiece
}

/** The files the commits changed, each once, sorted; a merge changes none of its own. */
export function filesOfCommits(commits: readonly PieceCommit[]): string[] {
  const changed = commits.flatMap((commit) => {
    return commit.merge ? [] : commit.files
  })
  return [...new Set(changed)].sort()
}

/** The tasks of a piece's plan with their state; none when it has no plan that can be read. */
function tasksOf(
  papers: readonly StatusPaper[],
  piece: WorkPiece,
  work: { readonly commits: readonly PieceCommit[]; readonly events: readonly WorkEvent[] },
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
  return plan?.text === undefined
    ? []
    : pieceTasks({ tasks: planTasks(plan.text), own: piece.tasks }, { ...work, rolesAtWork })
}

function pieceStatus(
  main: string,
  piece: WorkPiece,
  known: { readonly events: readonly WorkEvent[]; readonly commits: readonly PieceCommit[]; readonly run: RunGit }
) {
  const { events, run } = known
  const ownEvents = events.filter((event) => {
    return event.work === piece.handle
  })
  const commits = withPlacedTasks(known.commits, ownEvents)
  const agents = agentsOfPiece(events, piece.handle, (agent) => {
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
    agentsWithNoWork: openDispatchesWithNoPiece(events, now),
    staleCitations,
  }
}
