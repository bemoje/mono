/**
 * Everything there is about the work, gathered once: the events, each work with
 * its papers, its commits and its plan's subtasks, its agents, and the citations of laws that do not stand. ./statusText.ts
 * makes it into `.work/status.md` (./statusFile.ts runs it), ../server/siteFacts.ts into what the console shows.
 *
 * - A work's commits are those whose message names it (`Work: <handle>`), on any branch.
 * - Which agents are running, of a work and of none: ../agents/agentStatus.ts.
 * - A work's last news is the newest of its events and of its commits.
 * - Its definition is the head of its plan, its stage what it owes next (../works/workStage.ts).
 */
import type { AgentStatus } from '../agents/agentStatus'
import type { LastSignOfLife } from '../agents/agentStatus'
import type { Law } from '../laws/lawBook'
import type { RunGit } from '../git/runGit'
import type { Paper } from '../works/papers'
import type { Commit } from '../works/commits'
import type { WorkSubtask } from '../works/workSubtasks'
import type { WrittenEvent } from '../events/writtenEvent'
import type { Work } from '../works/works'
import type { WorkDefinition } from '../works/workDefinition'
import type { WorkStage } from '../works/workStage'
import { agentStateAt } from '../agents/agentStatus'
import { agentsOfWork } from '../agents/agentStatus'
import { agentsWithNoWork } from '../agents/agentStatus'
import { filesOfCommits } from '../works/commits'
import { commitsWithNoSubtask } from '../works/commits'
import { designAndPlanOf } from '../works/papers'
import { paperPathsOf } from '../works/papers'
import { paperCitationProblems } from '../laws/lawCitations'
import fs from 'node:fs'
import path from 'node:path'
import { workStage } from '../works/workStage'
import { workSubtasks } from '../works/workSubtasks'
import { planSubtasks } from '../works/planSubtasks'
import { readAllAgentActivity } from '../database/liveTable'
import { readCommitsByWork } from '../works/commits'
import { readDefinition } from '../works/workDefinition'
import { withOwnSubtasks } from '../works/workDefinition'
import { isHiddenPaper } from '../works/paperJudging'
import { readPaperFile } from '../works/paperJudging'
import { withPlacedSubtasks } from '../works/commits'
import { shownWeek } from '../works/shownWeek'

export type WorkStatus = {
  readonly work: Work
  readonly agents: readonly AgentStatus[]
  readonly subtasks: readonly WorkSubtask[]
  /** The commits that name it, newest first, with the subtask a `commit-placed` gives one. */
  readonly commits: readonly Commit[]
  /** Those of them that should name a subtask of its plan and do not. */
  readonly commitsWithNoSubtask: readonly Commit[]
  /** Its design, its plan and every file of its folder, newest first. */
  readonly papers: readonly Paper[]
  /** When the newest thing known about it came in: an event of it, a commit that names it. */
  readonly newsAt: string
  /** The files its commits changed, each once (a merge's are left out). */
  readonly files: readonly string[]
  /** The head of its plan, when it is one: the stage says what keeps it from being one. */
  readonly definition?: WorkDefinition
  readonly stage: WorkStage
}

export type StatusFacts = {
  readonly madeAt: string
  /** The main checkout, absolute, with `/`: what a file's link is built on. */
  readonly root: string
  /** The repository on GitHub, `owner/name`, when the origin says it. */
  readonly repo?: string
  readonly laws: readonly Law[]
  readonly events: readonly WrittenEvent[]
  readonly works: readonly WorkStatus[]
  readonly agentsWithNoWork: readonly AgentStatus[]
  /** Citations, in the papers of the open works, of a law that does not stand. */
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

/** A work's papers: its design and its plan, then the files of its folder; none that is hidden. */
function readPapers(mainCheckout: string, work: Work, run: RunGit): Paper[] {
  return paperPathsOf(mainCheckout, work).flatMap((file) => {
    const paper = readPaperFile(mainCheckout, file, { folder: work.folder, run })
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

/** The text of a work's plan; none when it has no plan that can be read. */
function planTextOf(papers: readonly Paper[], work: Work): string | undefined {
  const { plan: planPath } = designAndPlanOf(
    work,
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
 * A work with its agents, subtasks, commits, papers and stage.
 *
 * @param how.now - Milliseconds since 1970.
 */
function gatherWorkStatus(
  mainCheckout: string,
  work: Work,
  how: {
    readonly events: readonly WrittenEvent[]
    readonly commits: readonly Commit[]
    readonly lastSignOfLife: LastSignOfLife
    readonly run: RunGit
    readonly now: number
  }
): WorkStatus {
  const { events, run } = how
  const ownEvents = events.filter((event) => {
    return event.work === work.handle
  })
  const commits = withPlacedSubtasks(how.commits, ownEvents)
  const agents = agentsOfWork(events, work.handle, how.lastSignOfLife)
  const papers = readPapers(mainCheckout, work, run)
  const runningRoles = agents.flatMap((agent) => {
    return agentStateAt(agent, how.now) === 'running' ? [agent.role] : []
  })
  const plan = planTextOf(papers, work)
  const subtasks =
    plan === undefined
      ? []
      : workSubtasks(
          { subtasks: planSubtasks(plan), own: work.tasks },
          { commits, events: ownEvents, runningRoles }
        )
  const reading = plan === undefined ? undefined : withOwnSubtasks(readDefinition(plan), work.tasks)
  const news: [string, ...string[]] = [
    work.openedAt,
    ...ownEvents.map((event) => {
      return event.at
    }),
    ...commits.map((commit) => {
      return commit.at
    }),
  ]
  return {
    work,
    agents,
    subtasks,
    commits,
    // Only a work with a plan has subtasks for a commit to name
    commitsWithNoSubtask: subtasks.length > 0 ? commitsWithNoSubtask(commits) : [],
    papers,
    newsAt: newestTimestampOf(news),
    files: filesOfCommits(commits),
    ...(reading && 'definition' in reading ? { definition: reading.definition } : {}),
    stage: workStage({ work: work.handle, isClosed: work.closed !== undefined, reading, commits, events }),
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
  const { events, works: shownWorks } = shownWeek(mainCheckout, { run: how.run, now })
  const commits = readCommitsByWork(mainCheckout, shownWorks, how.run)
  const lastSignOfLife = lastSignsOfLife(mainCheckout)
  const works = shownWorks.map((work) => {
    return gatherWorkStatus(mainCheckout, work, {
      events,
      commits: commits.get(work.handle) ?? [],
      lastSignOfLife,
      run: how.run,
      now,
    })
  })
  const repo = githubRepoOf(mainCheckout, how.run)
  // Not a closed work's papers: they are history, cited what stood when they were written, and nobody edits them
  const openPapers = works.flatMap((one) => {
    return one.work.closed ? [] : one.papers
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
    works,
    agentsWithNoWork: agentsWithNoWork(events, lastSignOfLife),
    staleCitations,
  }
}
