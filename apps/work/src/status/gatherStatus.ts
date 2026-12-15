/**
 * Everything there is about the work, gathered once: the events, each piece of work with
 * its papers, its commits and its plan's tasks, its agents, and the citations of laws that do not stand. ./statusText.ts
 * makes it into `.work/status.md` (./statusFile.ts runs it), ../server/siteFacts.ts into what the console shows.
 *
 * - A piece's commits are those whose message names it (`Work: <handle>`), on any branch.
 * - Which agents are at work, of a piece and of none: ../agents/agentStatus.ts.
 * - A piece's last news is the newest of its events and of its commits.
 * - Its definition is the head of its plan, its stage what it owes next (../pieces/pieceStage.ts).
 */
import type { AgentStatus } from '../agents/agentStatus'
import type { LastSignOfLife } from '../agents/agentStatus'
import type { Law } from '../laws/lawBook'
import type { RunGit } from '../git/runGit'
import type { Paper } from '../pieces/papers'
import type { PieceCommit } from '../pieces/commits'
import type { PieceTask } from '../pieces/pieceTasks'
import type { WorkEvent } from '../events/workEvent'
import type { Piece } from '../pieces/pieces'
import type { PieceDefinition } from '../pieces/pieceDefinition'
import type { PieceStage } from '../pieces/pieceStage'
import { agentStateAt } from '../agents/agentStatus'
import { agentsOfPiece } from '../agents/agentStatus'
import { agentsWithNoPiece } from '../agents/agentStatus'
import { filesOfCommits } from '../pieces/commits'
import { commitsWithNoTask } from '../pieces/commits'
import { designAndPlanOf } from '../pieces/papers'
import { paperPathsOf } from '../pieces/papers'
import { paperCitationProblems } from '../laws/lawCitations'
import fs from 'node:fs'
import path from 'node:path'
import { pieceStage } from '../pieces/pieceStage'
import { pieceTasks } from '../pieces/pieceTasks'
import { planTasks } from '../pieces/planTasks'
import { readAllAgentActivity } from '../database/liveTable'
import { readCommitsByPiece } from '../pieces/commits'
import { readDefinition } from '../pieces/pieceDefinition'
import { withOwnTasks } from '../pieces/pieceDefinition'
import { isHiddenPaper } from '../pieces/paperJudging'
import { readPaperFile } from '../pieces/paperJudging'
import { withPlacedTasks } from '../pieces/commits'
import { weekOfWork } from '../pieces/weekOfWork'

export type PieceStatus = {
  readonly piece: Piece
  readonly agents: readonly AgentStatus[]
  readonly tasks: readonly PieceTask[]
  /** The commits that name it, newest first, with the task a `commit-placed` gives one. */
  readonly commits: readonly PieceCommit[]
  /** Those of them that should name a task of its plan and do not. */
  readonly commitsWithNoTask: readonly PieceCommit[]
  /** Its design, its plan and every file of its folder, newest first. */
  readonly papers: readonly Paper[]
  /** When the newest thing known about it came in: an event of it, a commit that names it. */
  readonly newsAt: string
  /** The files its commits changed, each once (a merge's are left out). */
  readonly files: readonly string[]
  /** The head of its plan, when it is one: the stage says what keeps it from being one. */
  readonly definition?: PieceDefinition
  readonly stage: PieceStage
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
  readonly agentsWithNoPiece: readonly AgentStatus[]
  /** Citations, in the papers of the open pieces, of a law that does not stand. */
  readonly staleCitations: readonly string[]
}

/** The repository on GitHub as the origin's address names it, `owner/name`. */
function githubRepoOf(mainCheckout: string, run: RunGit): string | undefined {
  try {
    const url = run(['remote', 'get-url', 'origin'], mainCheckout).trim()
    return /github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?$/.exec(url)?.[1]
  } catch {
    return undefined
  }
}

/** A piece's papers: its design and its plan, then the files of its folder; none that is hidden. */
function readPapers(mainCheckout: string, piece: Piece, run: RunGit): Paper[] {
  return paperPathsOf(mainCheckout, piece).flatMap((file) => {
    const paper = readPaperFile(mainCheckout, file, { folder: piece.folder, run })
    if (isHiddenPaper(paper)) {
      return []
    }
    return [
      {
        name: path.basename(file),
        path: file,
        ...('text' in paper ? { text: paper.text } : { unreadable: paper.reason }),
        ...(paper.bytes === undefined ? {} : { bytes: paper.bytes }),
      },
    ]
  })
}

/** The text of a piece's plan; none when it has no plan that can be read. */
function planTextOf(papers: readonly Paper[], piece: Piece): string | undefined {
  const { plan: planPath } = designAndPlanOf(
    piece,
    papers.map((paper) => {
      return paper.path
    })
  )
  return papers.find((paper) => {
    return paper.path === planPath
  })?.text
}

/** Each agent's row of `live`: when it was written, and its worktree while that folder is there. */
function lastSignsOfLife(mainCheckout: string): LastSignOfLife {
  const live = readAllAgentActivity(mainCheckout)
  return (agent) => {
    const row = live[agent]
    if (!row) {
      return
    }
    const isWorktreeThere = row.worktree !== '' && fs.existsSync(path.join(mainCheckout, row.worktree))
    return { at: row.at, ...(isWorktreeThere ? { worktree: row.worktree } : {}) }
  }
}

/**
 * A piece with its agents, tasks, commits, papers and stage.
 *
 * @param how.now - Milliseconds since 1970.
 */
function gatherPieceStatus(
  mainCheckout: string,
  piece: Piece,
  how: {
    readonly events: readonly WorkEvent[]
    readonly commits: readonly PieceCommit[]
    readonly lastSignOfLife: LastSignOfLife
    readonly run: RunGit
    readonly now: number
  }
): PieceStatus {
  const { events, run } = how
  const ownEvents = events.filter((event) => {
    return event.work === piece.handle
  })
  const commits = withPlacedTasks(how.commits, ownEvents)
  const agents = agentsOfPiece(events, piece.handle, how.lastSignOfLife)
  const papers = readPapers(mainCheckout, piece, run)
  const rolesAtWork = agents.flatMap((agent) => {
    return agentStateAt(agent, how.now) === 'at-work' ? [agent.role] : []
  })
  const plan = planTextOf(papers, piece)
  const tasks =
    plan === undefined
      ? []
      : pieceTasks({ tasks: planTasks(plan), own: piece.tasks }, { commits, events: ownEvents, rolesAtWork })
  const reading = plan === undefined ? undefined : withOwnTasks(readDefinition(plan), piece.tasks)
  const news: [string, ...string[]] = [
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
    newsAt: newestTimestampOf(news),
    files: filesOfCommits(commits),
    ...(reading && 'definition' in reading ? { definition: reading.definition } : {}),
    stage: pieceStage({ work: piece.handle, isClosed: piece.closed !== undefined, reading, commits, events }),
  }
}

/** The newest of ISO times of one shape, which sort as texts. */
function newestTimestampOf(times: readonly [string, ...string[]]): string {
  return times.reduce((newest, time) => {
    return time > newest ? time : newest
  })
}

/**
 * Everything there is, gathered once: what the status file and the site are made of.
 *
 * @param how.now - Milliseconds since 1970.
 */
export function gatherStatus(
  mainCheckout: string,
  how: { readonly run: RunGit; readonly laws: readonly Law[]; readonly now?: number }
): StatusFacts {
  const now = how.now ?? Date.now()
  const { events, pieces: shownPieces } = weekOfWork(mainCheckout, { run: how.run, now })
  const commits = readCommitsByPiece(mainCheckout, shownPieces, how.run)
  const lastSignOfLife = lastSignsOfLife(mainCheckout)
  const pieces = shownPieces.map((piece) => {
    return gatherPieceStatus(mainCheckout, piece, {
      events,
      commits: commits.get(piece.handle) ?? [],
      lastSignOfLife,
      run: how.run,
      now,
    })
  })
  const repo = githubRepoOf(mainCheckout, how.run)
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
    root: path.resolve(mainCheckout).replaceAll('\\', '/'),
    ...(repo ? { repo } : {}),
    laws: how.laws,
    events,
    pieces,
    agentsWithNoPiece: agentsWithNoPiece(events, lastSignOfLife),
    staleCitations,
  }
}
