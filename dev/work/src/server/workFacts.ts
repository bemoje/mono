import type { AgentStatus } from '../agents/agentStatus'
import type { SiteCommit } from './siteTypes'
import type { SiteHow } from './siteParts'
import type { SiteItemParts } from './siteParts'
import type { SitePaper } from './siteTypes'
import type { SiteQuestion } from './siteTypes'
import type { SiteSources } from './siteParts'
import type { SiteSubtask } from './siteTypes'
import type { SiteWorkAgent } from './siteTypes'
import type { SiteWorkAnswer } from './siteTypes'
import type { SiteWorkPage } from './siteTypes'
import type { TaskStatus } from '../status/gatherStatus'
import type { WorkStatus } from '../status/gatherStatus'
import type { Commit } from '../works/commits'
import { awaitedAnswerOf } from '../git/gitQuery'
import { refsStamp } from './stamps'
import { SPEC_FILE_NAME } from '../works/workNames'
import { shortNameOf } from '../works/workNames'
import { agentStateAt } from '../agents/agentStatus'
import { countAgentMessages } from '../database/agentMessagesTable'
import fs from 'node:fs'
import { isLeftOpen } from './siteParts'
import { isOfKind } from './siteParts'
import { itemOf } from './siteParts'
import { keptTextFlagsByAgent } from '../database/agentTextsTable'
import { linkOfHandle } from './siteParts'
import { linkOfOrigin } from './siteParts'
import { markdownHtml } from './markdownHtml'
import { originOf } from '../works/workOrigins'
import path from 'node:path'
import { readAllAgentDids } from '../database/agentDidsTable'
import { siteItemOf } from './siteParts'
import { siteLeftOpenOf } from './siteParts'
import { siteQuestionOf } from './siteParts'
import { siteSaidOf } from './siteParts'
import { siteSourcesOf } from './siteParts'
import { specOpening } from './specOpening'
import { subtaskOfRole } from '../works/subtaskOrder'
import { worksLedToBy } from '../works/workOrigins'
import { worktreePathOf } from '../git/worktrees'

const PAPER_KINDS = ['spec', 'plan', 'design', 'other'] as const

/**
 * Everything that belongs to the work or task `name` names, by its short name or its handle, gathered now. One not of
 * this week is not found.
 */
export async function workFacts(mainCheckout: string, name: string, how: SiteHow): Promise<SiteWorkAnswer> {
  const isAsked = (handle: string) => {
    return handle === name || shortNameOf(handle) === name
  }
  const sources = await siteSourcesOf(mainCheckout, how, (work) => {
    return isAsked(work.handle)
  })
  const status = [...sources.facts.works, ...sources.facts.tasks].find((one) => {
    return isAsked(itemOf(one).handle)
  })
  if (!status) {
    return { isFound: false }
  }
  const parts = await siteItemOf(status, sources)
  return { isFound: true, work: workPageOf(parts, await siteCommits(status, sources), sources) }
}

function workPageOf(parts: SiteItemParts, commits: readonly SiteCommit[], sources: SiteSources): SiteWorkPage {
  const { status, row, files } = parts
  const item = itemOf(status)
  const { events } = sources.facts
  const questions = questionsOfItem(item.handle, sources)
  const { subtasks, otherAgents } = subtasksAndAgents(parts, { questions, commits }, sources)
  const origin = originOf(events, item.handle)
  const cameFrom = origin === undefined ? undefined : linkOfOrigin(origin, sources)
  const spec = 'work' in status ? specOfWork(status, sources) : undefined
  const worktree = worktreeOf(status, sources)
  const ofIt = events.filter((event) => {
    return (event.work ?? event.task) === item.handle
  })
  return {
    ...row,
    madeAt: sources.facts.madeAt,
    openedAt: item.openedAt,
    blockedOn: status.blockedOn.map(sources.html.text),
    ...(spec ? { spec } : {}),
    ...(worktree ? { worktree } : {}),
    commits,
    ...(cameFrom ? { cameFrom } : {}),
    ledTo: worksLedToBy(events, item.handle).map((work) => {
      return linkOfHandle(work.handle, sources)
    }),
    questions,
    subtasks,
    otherAgents,
    files,
    said: ofIt
      .filter(isOfKind('note', 'decision'))
      .toReversed()
      .map((event) => {
        return siteSaidOf(event, sources)
      }),
    leftOpen: ofIt.filter(isLeftOpen).map((event) => {
      return siteLeftOpenOf(event, sources)
    }),
    papers: sitePapers(status),
  }
}

// The open first, then the newest first
function questionsOfItem(handle: string, sources: SiteSources): SiteQuestion[] {
  return sources.facts.events
    .filter(isOfKind('awaiting-owner'))
    .filter((asked) => {
      return (asked.work ?? asked.task) === handle
    })
    .toReversed()
    .map((asked) => {
      return siteQuestionOf(asked, sources)
    })
    .toSorted((one, other) => {
      return Number(Boolean(one.settled)) - Number(Boolean(other.settled))
    })
}

// Its commits, newest first, each with its address once the origin has it
async function siteCommits(status: WorkStatus | TaskStatus, sources: SiteSources): Promise<SiteCommit[]> {
  const { repo } = sources.facts
  const { handle, openedAt } = itemOf(status)
  const onOrigin =
    repo && status.commits.length > 0 ? await shasOnOrigin({ handle, openedAt }, sources) : new Set<string>()
  return status.commits.map((commit) => {
    return siteCommitOf(commit, onOrigin.has(commit.sha) ? repo : undefined)
  })
}

function siteCommitOf({ sha, subject, at }: Commit, repo: string | undefined): SiteCommit {
  return { sha, subject, at, ...(repo ? { url: `https://github.com/${repo}/commit/${sha}` } : {}) }
}

// The commits since it was opened that a branch of the origin has; read again
// when a branch has moved
function shasOnOrigin(
  { handle, openedAt }: { readonly handle: string; readonly openedAt: string },
  { mainCheckout, reading }: SiteSources
): Promise<Set<string>> {
  return reading.memory.recall(`origin ${handle}`, refsStamp(mainCheckout), async () => {
    const args = ['log', '--remotes=origin', '--format=%H', `--since=${openedAt}`, '--']
    const none = new Set<string>()
    const read = (printed: string) => {
      return new Set(printed.split(/\r?\n/).filter(Boolean))
    }
    return awaitedAnswerOf({ args, read, none }, mainCheckout, reading.readGit)
  })
}

function specOfWork({ work, papers }: WorkStatus, sources: SiteSources): SiteWorkPage['spec'] {
  const spec = papers.find((paper) => {
    return paper.path === `${work.directory}/${SPEC_FILE_NAME}`
  })
  if (spec?.text === undefined) {
    return undefined
  }
  const { text, isWhole } = specOpening(spec.text)
  return { html: markdownHtml(text, sources.targets), isWhole, paper: spec.path }
}

// From the main checkout, while it is there
function worktreeOf(status: WorkStatus | TaskStatus, sources: SiteSources): string | undefined {
  if (!('work' in status)) {
    return undefined
  }
  const worktree = worktreePathOf(sources.mainCheckout, status.work.handle)
  return fs.existsSync(worktree) ? path.relative(sources.mainCheckout, worktree).replaceAll('\\', '/') : undefined
}

// The agents of the work: those a subtask's role names with it, the rest apart
function subtasksAndAgents(
  parts: SiteItemParts,
  of: { readonly questions: readonly SiteQuestion[]; readonly commits: readonly SiteCommit[] },
  sources: SiteSources
): { readonly subtasks: SiteSubtask[]; readonly otherAgents: SiteWorkAgent[] } {
  const { status, row } = parts
  const defined = 'work' in status ? status.subtasks : []
  const numberOfAgent = (agent: AgentStatus) => {
    const named = subtaskOfRole(agent.role)
    const n = named?.kind === 'subtask' ? named.n : undefined
    return defined.some((subtask) => {
      return subtask.n === n
    })
      ? n
      : undefined
  }
  const agentOf = workAgentOf(parts, sources)
  const newestFirst = status.agents.toReversed()
  const gateSubtask =
    defined.find((subtask) => {
      return subtask.kind === 'gate' && subtask.state !== 'done'
    }) ??
    defined.findLast((subtask) => {
      return subtask.kind === 'gate'
    })
  const subtasks = defined.map((subtask): SiteSubtask => {
    const { n, kind, title, model, state, doneAt } = subtask
    const marked = sources.facts.events.findLast((event) => {
      return event.type === 'subtask-done' && event.work === row.handle && event.subtask === n
    })
    return {
      n,
      kind,
      title: sources.html.title(title),
      ...(model ? { model } : {}),
      state,
      ...(doneAt ? { doneAt } : {}),
      ...(marked?.type === 'subtask-done' ? { doneWhy: sources.html.text(marked.why) } : {}),
      commits: commitsOfSubtask(status, n, of.commits),
      waitsOn: of.questions.flatMap((question) => {
        return !question.settled && question.holdsUpSubtask === n ? [question.name] : []
      }),
      agents: newestFirst
        .filter((agent) => {
          return numberOfAgent(agent) === n
        })
        .map(agentOf),
      ...(row.gate && gateSubtask?.n === n ? { gate: row.gate } : {}),
    }
  })
  const otherAgents = newestFirst
    .filter((agent) => {
      return numberOfAgent(agent) === undefined
    })
    .map(agentOf)
  return { subtasks, otherAgents }
}

// Those of the work's commits, with their addresses, that name the subtask
function commitsOfSubtask(
  status: WorkStatus | TaskStatus,
  n: number,
  commits: readonly SiteCommit[]
): SiteCommit[] {
  const shas = new Set(
    status.commits.flatMap((commit) => {
      return commit.subtask === n ? [commit.sha] : []
    })
  )
  return commits.filter((commit) => {
    return shas.has(commit.sha)
  })
}

function workAgentOf(parts: SiteItemParts, sources: SiteSources): (agent: AgentStatus) => SiteWorkAgent {
  const { mainCheckout, now } = sources
  const texts = keptTextFlagsByAgent(mainCheckout)
  const told = countAgentMessages(mainCheckout)
  const dids = readAllAgentDids(mainCheckout)
  const subtasks = 'work' in parts.status ? (parts.status.definition?.subtasks ?? []) : []
  return (agent) => {
    const running = parts.running.find((one) => {
      return one.id === agent.id
    })
    const named = subtaskOfRole(agent.role)
    const model =
      running?.model ??
      agent.model ??
      (named?.kind === 'subtask'
        ? subtasks.find((subtask) => {
            return subtask.n === named.n
          })?.model
        : undefined)
    return {
      id: agent.id,
      role: agent.role,
      ...(model ? { model } : {}),
      state: agentStateAt(agent, now),
      joinedAt: agent.joinedAt,
      ...(agent.reportedAt ? { reportedAt: agent.reportedAt } : {}),
      ...(running ? { now: running } : {}),
      before: running ? (dids[agent.id] ?? []).slice(0, 2) : [],
      hasBrief: texts.get(agent.id)?.brief ?? false,
      hasReport: texts.get(agent.id)?.report ?? false,
      toldCount: told.get(agent.id) ?? 0,
    }
  }
}

// Spec, plan and design first, then the newest first
function sitePapers(status: WorkStatus | TaskStatus): SitePaper[] {
  const { directory } = itemOf(status)
  return status.papers
    .map(({ path: file, bytes, unreadable }): SitePaper => {
      const name = path.posix.relative(directory, file)
      return {
        name,
        path: file,
        kind: paperKindOf(name),
        ...(bytes === undefined ? {} : { bytes }),
        ...(unreadable === undefined ? {} : { unreadable }),
      }
    })
    .toSorted((one, other) => {
      return PAPER_KINDS.indexOf(one.kind) - PAPER_KINDS.indexOf(other.kind)
    })
}

function paperKindOf(name: string): SitePaper['kind'] {
  if (name === SPEC_FILE_NAME) {
    return 'spec'
  }
  const named = /(?:^|-)(plan|design)\.md$/i.exec(path.posix.basename(name))?.[1]?.toLowerCase()
  return named === 'plan' || named === 'design' ? named : 'other'
}
