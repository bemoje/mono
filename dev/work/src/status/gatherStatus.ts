/**
 * Everything there is about the work, gathered once: the events, each work and task with its papers, its commits, its
 * gate passes and its agents, a work's subtasks and stage, and the citations of laws that do not stand.
 * ./statusText.ts makes it into `.work/status.md` (./statusFile.ts runs it), ../server/siteFacts.ts into what the
 * console shows.
 *
 * - The commits of a work or task are those whose message names it (`Work: <handle>`, `Task: <handle>`), on any branch.
 * - A work is gated on the tip of the branch of its handle, or the tip it had when merged, whatever its message says.
 * - Which agents are running: ../agents/agentStatus.ts.
 * - Its last news is the newest of its events and of its commits.
 * - A work's definition is in its spec, its stage what it owes next (../works/workStage.ts).
 */
import type { AgentStatus } from '../agents/agentStatus'
import type { LastSignOfLife } from '../agents/agentStatus'
import type { Law } from '../laws/lawBook'
import type { RunGit } from '../git/runGit'
import type { Paper } from '../works/papers'
import type { BranchTip } from '../works/commits'
import type { Commit } from '../works/commits'
import type { DefinitionReading } from '../works/workDefinition'
import type { GatePass } from '../works/gatePasses'
import { SHORT_SHA_LENGTH } from '../works/commits'
import { SPEC_FILE_NAME } from '../works/workNames'
import type { Task } from '../tasks/tasks'
import type { WorkSubtask } from '../works/workSubtasks'
import type { WrittenEvent } from '../events/writtenEvent'
import type { Work } from '../works/works'
import type { WorkDefinition } from '../works/workDefinition'
import type { WorkOrTask } from '../works/workOrTask'
import type { StageEvidence } from '../works/workStage'
import type { WorkStage } from '../works/workStage'
import { agentStateAt } from '../agents/agentStatus'
import { agentsOf } from '../agents/agentStatus'
import { branchTipCommit } from '../works/commits'
import { commitsByHandle } from '../works/commits'
import { descendantsOf } from '../works/commits'
import { filesOfCommits } from '../works/commits'
import { mergedTipOf } from '../works/commits'
import { commitsWithNoSubtask } from '../works/commits'
import { designAndPlanOf } from '../works/papers'
import { doneTimes } from '../works/workStage'
import { gatePassesOf } from '../works/gatePasses'
import { paperPathsOf } from '../works/papers'
import { paperCitationProblems } from '../laws/lawCitations'
import fs from 'node:fs'
import path from 'node:path'
import { lastPassOf } from '../works/gatePasses'
import { workStage } from '../works/workStage'
import { workSubtasks } from '../works/workSubtasks'
import { readAllAgentActivity } from '../database/liveTable'
import { readBranchTips } from '../works/commits'
import { readCommits } from '../works/commits'
import { readDefinition } from '../works/workDefinition'
import { isHiddenPaper } from '../works/paperJudging'
import { readPaperFile } from '../works/paperJudging'
import { withPlacedSubtasks } from '../works/commits'
import { shownWeek } from '../works/shownWeek'

/** What a work and a task have alike in the status. */
type CommonStatus = {
  readonly agents: readonly AgentStatus[]
  /** The commits that name it, newest first; a work's with the subtask a `commit-placed` gives one. */
  readonly commits: readonly Commit[]
  /** The gate passes of one of its commits, or of the tip of its branch, there or merged (../works/gatePasses.ts). */
  readonly gatePasses: readonly GatePass[]
  /** Its design, its plan and every file of its folder, newest first. */
  readonly papers: readonly Paper[]
  /** When the newest thing known about it came in: an event of it, a commit that names it. */
  readonly newsAt: string
  /** The files its commits changed, each once (a merge's are left out). */
  readonly files: readonly string[]
}

export type WorkStatus = CommonStatus & {
  readonly work: Work
  readonly subtasks: readonly WorkSubtask[]
  /** Its commits that should name a subtask of its definition and do not. */
  readonly commitsWithNoSubtask: readonly Commit[]
  /** Its spec's subtasks, when they are a definition: the stage says what keeps them from being one. */
  readonly definition?: WorkDefinition
  readonly stage: WorkStage
}

export type TaskStatus = CommonStatus & {
  readonly task: Task
  /** Why it may not close as done now, of an open task; none when it may. */
  readonly closeRefusal?: string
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
  /** The open tasks, and those closed in the week. */
  readonly tasks: readonly TaskStatus[]
  /** Citations, in the papers of the open works, of a law that does not stand. */
  readonly staleCitations: readonly string[]
}

/** What gathering the status of each work or task needs. */
type Gathering = {
  readonly mainCheckout: string
  readonly events: readonly WrittenEvent[]
  /** Every commit since the oldest work or task was opened, newest first. */
  readonly commits: readonly Commit[]
  readonly commitsByHandle: ReadonlyMap<string, readonly Commit[]>
  /** The tip of the branch of each open work that has one. */
  readonly tipsByHandle: ReadonlyMap<string, BranchTip>
  readonly lastSignOfLife: LastSignOfLife
  readonly run: RunGit
  /** Milliseconds since 1970. */
  readonly now: number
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
  const week = shownWeek(mainCheckout, now)
  const commits = readCommits(mainCheckout, [...week.works, ...week.tasks], how.run)
  const gathering: Gathering = {
    mainCheckout,
    events: week.events,
    commits,
    commitsByHandle: commitsByHandle(commits),
    tipsByHandle: readBranchTips(mainCheckout, openHandlesOf(week.works), how.run),
    lastSignOfLife: lastSignsOfLife(mainCheckout),
    run: how.run,
    now,
  }
  const works = week.works.map((work) => {
    return gatherWorkStatus(work, gathering)
  })
  const repo = githubRepoOf(mainCheckout, how.run)
  return {
    madeAt: new Date(now).toISOString(),
    root: path.resolve(mainCheckout).replaceAll('\\', '/'),
    ...(repo ? { repo } : {}),
    laws: how.laws,
    events: week.events,
    works,
    tasks: week.tasks.map((task) => {
      return gatherTaskStatus(task, gathering)
    }),
    staleCitations: staleCitationsOf(works, how.laws),
  }
}

function openHandlesOf(works: readonly Work[]): string[] {
  return works.flatMap((work) => {
    return work.closed ? [] : [work.handle]
  })
}

/** A work with its agents, subtasks, commits, gate passes, papers and stage. */
function gatherWorkStatus(work: Work, gathering: Gathering): WorkStatus {
  const { events, mainCheckout } = gathering
  const ownEvents = events.filter((event) => {
    return event.work === work.handle
  })
  const papers = readPapers(mainCheckout, work, gathering.run)
  const reading = definitionOf(papers, work)
  const definition = reading && 'definition' in reading ? reading.definition : undefined
  const commits = withPlacedSubtasks(gathering.commitsByHandle.get(work.handle) ?? [], ownEvents)
  const tips = tipsOf(work, commits, gathering)
  const evidence = { handle: work.handle, commits, events, ...tips }
  const agents = agentsOf(events, work.handle, gathering.lastSignOfLife)
  const runningRoles = agents.flatMap((agent) => {
    return agentStateAt(agent, gathering.now) === 'running' ? [agent.role] : []
  })
  const subtasks = definition
    ? workSubtasks(definition, { done: doneTimes(definition, evidence), commits, runningRoles })
    : []
  const hasPlan = designAndPlanOf(pathsOf(papers)).plan !== undefined
  return {
    ...commonStatus(
      { ownEvents, commits, tip: tips.tip ?? tips.mergedTip, agents, papers, openedAt: work.openedAt },
      events
    ),
    work,
    subtasks,
    // Only a work with a definition has subtasks for a commit to name
    commitsWithNoSubtask: subtasks.length > 0 ? commitsWithNoSubtask(commits) : [],
    ...(definition ? { definition } : {}),
    stage: workStage({ ...evidence, isClosed: work.closed !== undefined, reading, hasPlan }),
  }
}

/** The commit at the tip of a work's branch, or, with no branch, the one that was when it was merged. */
function tipsOf(
  work: Work,
  commits: readonly Commit[],
  gathering: Gathering
): Pick<StageEvidence, 'tip' | 'mergedTip'> {
  const tip = gathering.tipsByHandle.get(work.handle)
  if (tip) {
    return { tip: branchTipCommit(tip, commits) }
  }
  const [newest] = commits
  const mergedTip = newest && mergedTipOf(work.handle, newest, gathering.commits)
  return mergedTip ? { mergedTip: branchTipCommit(mergedTip, commits) } : {}
}

/** A task with its agents, commits, gate passes and papers, and why it may not close yet. */
function gatherTaskStatus(task: Task, gathering: Gathering): TaskStatus {
  const { events } = gathering
  const ownEvents = events.filter((event) => {
    return event.task === task.handle
  })
  const commits = gathering.commitsByHandle.get(task.handle) ?? []
  const agents = agentsOf(events, task.handle, gathering.lastSignOfLife)
  const papers = readPapers(gathering.mainCheckout, task, gathering.run)
  const why = task.closed ? undefined : taskCloseRefusal({ task, agents, commits }, gathering)
  return {
    ...commonStatus({ ownEvents, commits, agents, papers, openedAt: task.openedAt }, events),
    task,
    ...(why === undefined ? {} : { closeRefusal: why }),
  }
}

/** What a work and a task have alike in the status, of their own events, commits, agents and papers. */
function commonStatus(
  own: {
    readonly ownEvents: readonly WrittenEvent[]
    readonly commits: readonly Commit[]
    /** A work's: the commit at the tip of its branch, there or merged. */
    readonly tip?: Commit | undefined
    readonly agents: readonly AgentStatus[]
    readonly papers: readonly Paper[]
    readonly openedAt: string
  },
  events: readonly WrittenEvent[]
): CommonStatus {
  const { commits, tip } = own
  // A branch with no commit of its own yet is at a commit of `dev`: its passes are not of the work
  const gated = tip && commits.length > 0 ? [tip, ...commits] : commits
  const times: [string, ...string[]] = [
    own.openedAt,
    ...own.ownEvents.map((event) => {
      return event.at
    }),
    ...commits.map((commit) => {
      return commit.at
    }),
  ]
  return {
    agents: own.agents,
    commits,
    gatePasses: gatePassesOf(gated, events, own.openedAt),
    papers: own.papers,
    newsAt: newestTimestampOf(times),
    files: filesOfCommits(commits),
  }
}

/**
 * Why an open task may not close as done now: an agent of it is running, or no gate passed, since the task was opened,
 * on its newest commit or on a later one that holds it; none when it may.
 */
function taskCloseRefusal(
  of: {
    readonly task: Task
    readonly agents: readonly AgentStatus[]
    readonly commits: readonly Commit[]
  },
  gathering: Gathering
): string | undefined {
  const { events, now } = gathering
  const running = of.agents.flatMap((agent) => {
    return agentStateAt(agent, now) === 'running' ? [`${agent.role} ${agent.id}`] : []
  })
  if (running.length > 0) {
    return `its agent ${running.join(', ')} is running: close it once its agent reported`
  }
  const [newest] = of.commits
  const asked = { gate: 'precommit', since: of.task.openedAt } as const
  if (!newest || lastPassOf([newest, ...descendantsOf(newest.sha, gathering.commits)], events, asked)) {
    return undefined
  }
  const sha = newest.sha.slice(0, SHORT_SHA_LENGTH)
  return `its newest commit ${sha} has no yarn precommit or yarn prepush that passed on it or on a later commit that holds it`
}

/** A work's definition: its spec's; none when it has no spec. */
function definitionOf(papers: readonly Paper[], work: Work): DefinitionReading | undefined {
  const spec = papers.find((paper) => {
    return paper.path === `${work.folder}/${SPEC_FILE_NAME}`
  })
  if (!spec) {
    return undefined
  }
  return spec.text === undefined
    ? { problems: [`its ${SPEC_FILE_NAME} ${spec.unreadable ?? 'cannot be read'}`] }
    : readDefinition(spec.text)
}

function pathsOf(papers: readonly Paper[]): string[] {
  return papers.map((paper) => {
    return paper.path
  })
}

/** The papers of a work or task: the files of its folder; none that is hidden. */
function readPapers(mainCheckout: string, item: WorkOrTask, run: RunGit): Paper[] {
  return paperPathsOf(mainCheckout, item).flatMap((file) => {
    const paper = readPaperFile(mainCheckout, file, { folder: item.folder, run })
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

/** The newest of ISO times of one shape, which sort as texts. */
function newestTimestampOf(times: readonly [string, ...string[]]): string {
  return times.reduce((newest, time) => {
    return time > newest ? time : newest
  })
}

/** The citations of a law that does not stand in the papers of the open works. */
function staleCitationsOf(works: readonly WorkStatus[], laws: readonly Law[]): string[] {
  // Not a closed work's papers: they are history, cited what stood when they were written, and nobody edits them
  const openPapers = works.flatMap((one) => {
    return one.work.closed ? [] : one.papers
  })
  return paperCitationProblems(
    openPapers.flatMap((paper) => {
      return paper.text === undefined ? [] : [{ file: paper.path, text: paper.text }]
    }),
    laws
  )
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
