import type { AgentStatus } from '../agents/agentStatus'
import type { IsAlive } from '../gates/gateRuns'
import type { LastSignOfLife } from '../agents/agentStatus'
import type { Law } from '../laws/lawBook'
import type { RunGit } from '../git/runGit'
import type { Paper } from '../works/papers'
import type { BranchTip } from '../works/commits'
import type { Commit } from '../works/commits'
import type { DefinitionReading } from '../works/workDefinition'
import type { GatePass } from '../works/gatePasses'
import type { Hold } from '../works/holds'
import type { QueuedItem } from '../queue/queuedItems'
import type { StatusGroup } from './statusGroups'
import type { StepSources } from './runningSteps'
import type { WaitingSpec } from '../works/waitingSpecs'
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
import { agentName } from '../agents/agentStatus'
import { agentStateAt } from '../agents/agentStatus'
import { agentsOf } from '../agents/agentStatus'
import { agentsOfNoWork } from '../agents/agentStatus'
import { approvalOf } from '../works/ownerApprovals'
import { branchTipCommit } from '../works/commits'
import { commitsByHandle } from '../works/commits'
import { descendantsOf } from '../works/commits'
import { filesOfCommits } from '../works/commits'
import { mergedTipOf } from '../works/commits'
import { mergedPullRequestOf } from '../works/commits'
import { commitsWithNoSubtask } from '../works/commits'
import { designAndPlanOf } from '../works/papers'
import { doneTimes } from '../works/workStage'
import { gatePassesOf } from '../works/gatePasses'
import { groupOfOpen } from './statusGroups'
import { holdOf } from '../works/holds'
import { isQuestion } from '../events/questions'
import { isProcessAlive } from '../gates/processAlive'
import { onHoldWords } from '../works/holds'
import { openMatters } from '../events/openMatters'
import { paperPathsOf } from '../works/papers'
import { paperCitationProblems } from '../laws/lawCitations'
import fs from 'node:fs'
import path from 'node:path'
import { lastPassOf } from '../works/gatePasses'
import { lastSignAtOf } from '../agents/agentActivity'
import { workStage } from '../works/workStage'
import { workSubtasks } from '../works/workSubtasks'
import { readLastingWaits } from '../database/waitsTable'
import { readWaitSources } from '../waits/readWaitSources'
import { readBranchTips } from '../works/commits'
import { readCommits } from '../works/commits'
import { readDefinition } from '../works/workDefinition'
import { isHiddenPaper } from '../works/paperJudging'
import { readPaperFile } from '../works/paperJudging'
import { withPlacedSubtasks } from '../works/commits'
import { shownWeek } from '../works/shownWeek'
import { readWaitingSpecs } from '../works/waitingSpecs'
import { waitingQueuedItems } from '../queue/queuedItems'
import { withRunningSteps } from './runningSteps'

// What a work and a task have alike in the status
type CommonStatus = {
  readonly group: StatusGroup
  /** Of an open one that is held. */
  readonly hold?: Hold
  /** What an open one is blocked on, each. */
  readonly blockedOn: readonly string[]
  readonly agents: readonly AgentStatus[]
  /** The commits that name it, newest first; a work's with the subtask a `commit-placed` gives one. */
  readonly commits: readonly Commit[]
  /** The gate passes of one of its commits, or of the tip of its branch, there or merged. */
  readonly gatePasses: readonly GatePass[]
  /** Its design, its plan and every file of its directory, newest first. */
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
  /** The branch of an open work, while it is there. */
  readonly branch?: string
  /** The number of its pull request, once GitHub's merge of it is a commit. */
  readonly mergedPullRequest?: number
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
  /** The agents of no work and no task, those that reported in the week too. */
  readonly lookups: readonly AgentStatus[]
  /** What is queued and is no work or task yet. */
  readonly queued: readonly QueuedItem[]
  /** The specs no work was opened from yet. */
  readonly specs: readonly WaitingSpec[]
  /** Citations, in the papers of the open works, of a law that does not stand. */
  readonly staleCitations: readonly string[]
}

// What gathering the status of each work or task needs
type Gathering = {
  readonly mainCheckout: string
  readonly events: readonly WrittenEvent[]
  // What waits to be settled
  readonly open: readonly WrittenEvent[]
  // Every commit since the oldest work or task was opened, newest first
  readonly commits: readonly Commit[]
  readonly commitsByHandle: ReadonlyMap<string, readonly Commit[]>
  // The tip of the branch of each open work that has one
  readonly tipsByHandle: ReadonlyMap<string, BranchTip>
  readonly lastSignOfLife: LastSignOfLife
  readonly steps: StepSources
  readonly run: RunGit
  // Milliseconds since 1970
  readonly now: number
}

/**
 * Everything there is about the work, gathered once, which the status file and
 * the site are made of: the events, each work and task with its papers, its
 * commits, its gate passes and its agents, a work's subtasks and stage, and the
 * citations of laws that do not stand.
 *
 * - The commits of a work or task are those whose message names it
 *   (`Work: <handle>`, `Task: <handle>`), on any branch.
 * - A work is gated on the tip of the branch of its handle, or the tip it had
 *   when merged, whatever its message says.
 * - Its last news is the newest of its events and of its commits.
 * - A work's definition is in its spec, its stage what it owes next.
 */
export function gatherStatus(
  mainCheckout: string,
  how: {
    readonly run: RunGit
    readonly laws: readonly Law[]
    /** Milliseconds since 1970. */
    readonly now?: number
    readonly isAlive?: IsAlive
  }
): StatusFacts {
  const now = how.now ?? Date.now()
  const week = shownWeek(mainCheckout, now)
  const commits = readCommits(mainCheckout, [...week.works, ...week.tasks], how.run)
  const clock = { now, isAlive: how.isAlive ?? isProcessAlive }
  const steps = {
    ...readWaitSources(mainCheckout, clock, week.events),
    waits: readLastingWaits(mainCheckout, clock),
  }
  const gathering: Gathering = {
    mainCheckout,
    events: week.events,
    open: openMatters(week.events, how.laws),
    commits,
    commitsByHandle: commitsByHandle(commits),
    tipsByHandle: readBranchTips(mainCheckout, openHandlesOf(week.works), how.run),
    lastSignOfLife: lastSignsOfLife(mainCheckout, steps.activity),
    steps,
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
    lookups: withRunningSteps(agentsOfNoWork(week.events, gathering.lastSignOfLife), steps),
    queued: waitingQueuedItems(week.events),
    specs: readWaitingSpecs(mainCheckout, how.run),
    staleCitations: staleCitationsOf(works, how.laws),
  }
}

function openHandlesOf(works: readonly Work[]): string[] {
  return works.flatMap((work) => {
    return work.closed ? [] : [work.handle]
  })
}

// A work with its agents, subtasks, commits, gate passes, papers and stage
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
  const mergedPullRequest = mergedPullRequestOf(work.handle, gathering.commits)
  const evidence = { handle: work.handle, commits, events, ...tips }
  const agents = withRunningSteps(agentsOf(events, work.handle, gathering.lastSignOfLife), gathering.steps)
  const runningRoles = agents.flatMap((agent) => {
    return agentStateAt(agent, gathering.now) === 'running' ? [agent.role] : []
  })
  const subtasks = definition
    ? workSubtasks(definition, { done: doneTimes(definition, evidence), commits, runningRoles })
    : []
  const hasPlan = designAndPlanOf(pathsOf(papers)).plan !== undefined
  const stage = workStage({ ...evidence, isClosed: work.closed !== undefined, reading, hasPlan })
  const isAtOwnerReview = stage.kind === 'subtask' && stage.subtask.kind === 'owner-review'
  // Refused, its next step is the changes the owner asked for
  const isReviewWaiting = isAtOwnerReview && approvalOf(events, work.handle, 'review').kind !== 'refused'
  return {
    ...commonStatus(
      { item: work, ownEvents, commits, tip: tips.tip ?? tips.mergedTip, agents, papers, isReviewWaiting },
      gathering
    ),
    work,
    subtasks,
    // Only a work with a definition has subtasks for a commit to name
    commitsWithNoSubtask: subtasks.length > 0 ? commitsWithNoSubtask(commits) : [],
    ...(definition ? { definition } : {}),
    stage,
    ...(gathering.tipsByHandle.has(work.handle) ? { branch: work.handle } : {}),
    ...(mergedPullRequest === undefined ? {} : { mergedPullRequest }),
  }
}

// The commit at the tip of a work's branch, or, with no branch, the one that
// was when it was merged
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

// A task with its agents, commits, gate passes and papers, and why it may not
// close yet
function gatherTaskStatus(task: Task, gathering: Gathering): TaskStatus {
  const { events } = gathering
  const ownEvents = events.filter((event) => {
    return event.task === task.handle
  })
  const commits = gathering.commitsByHandle.get(task.handle) ?? []
  const agents = withRunningSteps(agentsOf(events, task.handle, gathering.lastSignOfLife), gathering.steps)
  const papers = readPapers(gathering.mainCheckout, task, gathering.run)
  const why = task.closed ? undefined : taskCloseRefusal({ task, agents, commits }, gathering)
  return {
    ...commonStatus({ item: task, ownEvents, commits, agents, papers }, gathering),
    task,
    ...(why === undefined ? {} : { closeRefusal: why }),
  }
}

// What a work and a task have alike in the status, of their own events,
// commits, agents and papers
function commonStatus(
  own: {
    readonly item: WorkOrTask
    readonly ownEvents: readonly WrittenEvent[]
    readonly commits: readonly Commit[]
    // A work's: the commit at the tip of its branch, there or merged
    readonly tip?: Commit | undefined
    readonly agents: readonly AgentStatus[]
    readonly papers: readonly Paper[]
    // A work's: it waits for its owner review
    readonly isReviewWaiting?: boolean
  },
  { events, open }: Gathering
): CommonStatus {
  const { item, commits, tip } = own
  // A branch with no commit of its own yet is at a commit of the branch it was
  // made from: its passes are not of the work
  const gated = tip && commits.length > 0 ? [tip, ...commits] : commits
  const times: [string, ...string[]] = [
    item.openedAt,
    ...own.ownEvents.map((event) => {
      return event.at
    }),
    ...commits.map((commit) => {
      return commit.at
    }),
  ]
  return {
    ...standingOf(own, { events, open }),
    agents: own.agents,
    commits,
    gatePasses: gatePassesOf(gated, events, item.openedAt),
    papers: own.papers,
    newsAt: newestTimestampOf(times),
    files: filesOfCommits(commits),
  }
}

// Where a work or a task stands, whether it is held, and what it is blocked on
function standingOf(
  own: {
    readonly item: WorkOrTask
    readonly commits: readonly Commit[]
    readonly isReviewWaiting?: boolean
  },
  { events, open }: Pick<Gathering, 'events' | 'open'>
): Pick<CommonStatus, 'group' | 'hold' | 'blockedOn'> {
  const { handle, closed } = own.item
  if (closed) {
    return { group: 'done', blockedOn: [] }
  }
  const hold = holdOf(events, handle)
  const ownOpen = open.filter((event) => {
    return (event.work ?? event.task) === handle
  })
  return {
    group: groupOfOpen({
      isHeld: hold !== undefined,
      hasCommits: own.commits.length > 0,
      isOwnersTurn: Boolean(own.isReviewWaiting) || ownOpen.some(isQuestion),
    }),
    ...(hold ? { hold } : {}),
    blockedOn: ownOpen.flatMap((event) => {
      return event.type === 'blocked' ? [event.on] : []
    }),
  }
}

// Why an open task may not close as done now: it is held, an agent of it is
// running, or no gate passed, since the task was opened, on its newest commit
// or on a later one that holds it; none when it may
function taskCloseRefusal(
  of: {
    readonly task: Task
    readonly agents: readonly AgentStatus[]
    readonly commits: readonly Commit[]
  },
  gathering: Gathering
): string | undefined {
  const { events, now } = gathering
  const hold = holdOf(events, of.task.handle)
  if (hold) {
    return onHoldWords(of.task.handle, hold.until)
  }
  const running = of.agents.flatMap((agent) => {
    return agentStateAt(agent, now) === 'running' ? [agentName(agent)] : []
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

// A work's definition: its spec's; none when it has no spec
function definitionOf(papers: readonly Paper[], work: Work): DefinitionReading | undefined {
  const spec = papers.find((paper) => {
    return paper.path === `${work.directory}/${SPEC_FILE_NAME}`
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

// The papers of a work or task: the files of its directory; none that is hidden
function readPapers(mainCheckout: string, item: WorkOrTask, run: RunGit): Paper[] {
  return paperPathsOf(mainCheckout, item).flatMap((file) => {
    const paper = readPaperFile(mainCheckout, file, { directory: item.directory, run })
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

// Each agent's activity as last written: when, and its worktree while that
// directory is there
function lastSignsOfLife(mainCheckout: string, live: StepSources['activity']): LastSignOfLife {
  return (agent) => {
    const row = live[agent]
    if (!row) {
      return
    }
    const isWorktreeThere = row.worktree !== '' && fs.existsSync(path.join(mainCheckout, row.worktree))
    return {
      at: lastSignAtOf(row),
      ...(row.startedAt ? { startedAt: row.startedAt } : {}),
      ...(isWorktreeThere ? { worktree: row.worktree } : {}),
    }
  }
}

// The newest of ISO times of one shape, which sort as texts
function newestTimestampOf(times: readonly [string, ...string[]]): string {
  return times.reduce((newest, time) => {
    return time > newest ? time : newest
  })
}

// The citations of a law that does not stand in the papers of the open works
function staleCitationsOf(works: readonly WorkStatus[], laws: readonly Law[]): string[] {
  // Not a closed work's papers: they are history, cited what stood when they
  // were written, and nobody edits them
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

// The repository on GitHub as the origin's address names it, `owner/name`
function githubRepoOf(mainCheckout: string, run: RunGit): string | undefined {
  try {
    const url = run(['remote', 'get-url', 'origin'], mainCheckout).trim()
    return /github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?$/.exec(url)?.[1]
  } catch {
    return undefined
  }
}
