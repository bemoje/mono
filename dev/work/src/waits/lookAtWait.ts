import type { AgentActivity } from '../agents/agentActivity'
import type { AgentStatus } from '../agents/agentStatus'
import type { Clock } from './waitRuns'
import { DEV_NAME } from './waitTargets'
import type { GateRun } from '../gates/gateRuns'
import type { WaitTarget } from './waitTargets'
import type { WrittenEvent } from '../events/writtenEvent'
import { agentStateAt } from '../agents/agentStatus'
import { agentsOf } from '../agents/agentStatus'
import { agentsOfNoWork } from '../agents/agentStatus'
import { byGateEnd } from '../gates/gateRuns'
import { findQuestion } from '../events/questions'
import fs from 'node:fs'
import { isGateRunning } from '../gates/gateRuns'
import { isSamePath } from '../isSamePath'
import { lastSignAtOf } from '../agents/agentActivity'
import { located } from '../works/workDirectories'
import path from 'node:path'
import { questionNumberOfName } from '../events/questions'
import { waitTargetNamed } from './waitTargets'
import { waitTargetText } from './waitTargets'
import { worksOf } from '../works/works'
import { worktreePathOf } from '../git/worktrees'

const GATE_LOG_PATTERN = /^gate-.*\.log$/

/** What a look at a wait is made of: what the hooks, the gates and the events recorded. */
export type WaitSources = Clock & {
  readonly mainCheckout: string
  readonly events: readonly WrittenEvent[]
  readonly gateRuns: readonly GateRun[]
  /** By agent. */
  readonly activity: Readonly<Record<string, AgentActivity>>
}

/** What a wait has seen running, to say how that ended: the numbers of gate runs, or the IDs of agents. */
export type Watched = readonly string[]

export type WaitLook = {
  /** `never`: it can no longer happen. */
  readonly state: 'happened' | 'never' | 'waiting'
  /** What happened, or what is still waited for, in one line. */
  readonly say: string
  readonly watched: Watched
}

/** Whether what a wait is for has happened, can no longer happen, or is still to come. */
export function lookAtWait(target: WaitTarget, sources: WaitSources, watched: Watched = []): WaitLook {
  const LOOKS = { gate: lookAtGate, agent: lookAtAgents, answer: lookAtQuestion, landed: lookAtLanding } as const
  return LOOKS[target.kind](target, sources, watched)
}

function lookAtGate({ name }: WaitTarget, sources: WaitSources, watched: Watched): WaitLook {
  const checkout = name === DEV_NAME ? sources.mainCheckout : worktreePathOf(sources.mainCheckout, name)
  const runs = sources.gateRuns.filter((run) => {
    return isSamePath(run.checkout, checkout)
  })
  const running = runs.filter((run) => {
    return isGateRunning(run, sources.now, sources.isAlive)
  })
  const [first] = running
  if (first) {
    const say = `yarn ${first.gate} runs in ${name} since ${first.startedAt}`
    const seqs = running.map((run) => {
      return String(run.seq)
    })
    return { state: 'waiting', say, watched: seqs }
  }
  return { state: 'happened', say: endedGateText(name, { runs, watched }, sources), watched }
}

// How the last run ended, as far as the runs kept say
function endedGateText(
  name: string,
  seen: { readonly runs: readonly GateRun[]; readonly watched: Watched },
  sources: WaitSources
): string {
  const last = seen.runs.toSorted(byGateEnd).at(-1)
  if (!last) {
    return seen.watched.length > 0
      ? `the gate that ran in ${name} has ended, and how is no longer recorded`
      : `no gate runs in ${name}, and no run of one is recorded`
  }
  const { gate, exitCode } = last
  if (exitCode === undefined) {
    return `yarn ${gate} was stopped in ${name}`
  }
  if (exitCode === 0) {
    return `yarn ${gate} passed in ${name}`
  }
  const log = name === DEV_NAME ? undefined : gateLogSince(name, Date.parse(last.startedAt), sources)
  return `yarn ${gate} failed in ${name} with exit code ${exitCode}${log ? `; its log: ${log}` : ''}`
}

// The newest gate log in the work's directory written since the run started
function gateLogSince(handle: string, startedAtMs: number, sources: WaitSources): string | undefined {
  const work = worksOf(sources.events).find((one) => {
    return one.handle === handle
  })
  if (!work) {
    return undefined
  }
  const { directory } = located(sources.mainCheckout, work)
  const absolute = path.join(sources.mainCheckout, directory)
  const names = fs.existsSync(absolute) ? fs.readdirSync(absolute) : []
  const newest = names
    .filter((file) => {
      return GATE_LOG_PATTERN.test(file)
    })
    .map((file) => {
      return { file, modified: fs.statSync(path.join(absolute, file)).mtimeMs }
    })
    .filter((log) => {
      return log.modified >= startedAtMs
    })
    .toSorted((one, other) => {
      return one.modified - other.modified
    })
    .at(-1)
  return newest && `${directory}/${newest.file}`
}

function lookAtAgents(target: WaitTarget, sources: WaitSources, watched: Watched): WaitLook {
  const agents = agentsWaitedFor(target.name, sources)
  const running = agents.filter((agent) => {
    return agentStateAt(agent, sources.now) === 'running' && !isWaitingFor(target, sources, agent.id)
  })
  const isDev = target.name === DEV_NAME
  if (running.length > 0) {
    const ids = running.map((agent) => {
      return agent.id
    })
    const names = running.map(nameOfAgent).join(', ')
    const say = `${isDev ? 'of the lookups' : `of ${target.name}`}, still running: ${names}`
    return { state: 'waiting', say, watched: [...new Set([...watched, ...ids])] }
  }
  const over = agents.filter((agent) => {
    return agentStateAt(agent, sources.now) !== 'running'
  })
  const say = `no ${isDev ? 'lookup' : `agent of ${target.name}`} runs: ${reportersText(over, watched)}`
  return { state: 'happened', say, watched }
}

function agentsWaitedFor(name: string, sources: WaitSources): AgentStatus[] {
  const signOf = (agent: string) => {
    const row = sources.activity[agent]
    return row && { at: lastSignAtOf(row), worktree: row.worktree, startedAt: row.startedAt }
  }
  return name === DEV_NAME ? agentsOfNoWork(sources.events, signOf) : agentsOf(sources.events, name, signOf)
}

// One that waits for the same is not waited for: it would wait for itself
function isWaitingFor(target: WaitTarget, sources: WaitSources, agent: string): boolean {
  const words = sources.activity[agent]?.step?.waitsFor
  if (words?.what !== target.kind) {
    return false
  }
  try {
    return waitTargetText(waitTargetNamed(words, sources.events)) === waitTargetText(target)
  } catch {
    return false
  }
}

function nameOfAgent(agent: AgentStatus): string {
  return `${agent.role} ${agent.id}`
}

// Those the wait saw running; with none, the one that reported last and those
// that ended without a report
function reportersText(agents: readonly AgentStatus[], watched: Watched): string {
  const seen = agents.filter((agent) => {
    return watched.includes(agent.id)
  })
  const reported = agents.filter((agent) => {
    return agent.reportedAt !== undefined
  })
  const last = reported
    .toSorted((one, other) => {
      return (one.reportedAt ?? '').localeCompare(other.reportedAt ?? '')
    })
    .slice(-1)
  const unreported = agents.filter((agent) => {
    return agent.reportedAt === undefined
  })
  const told = seen.length > 0 ? seen : [...last, ...unreported]
  const texts = told.map((agent) => {
    return `${nameOfAgent(agent)} ${agent.reportedAt === undefined ? 'ended without a report' : 'reported'}`
  })
  return texts.join(', ') || 'none reported'
}

function lookAtQuestion({ name }: WaitTarget, sources: WaitSources, watched: Watched): WaitLook {
  const settled = findQuestion(sources.events, questionNumberOfName(name) ?? 0)?.settled
  if (!settled) {
    return { state: 'waiting', say: `${name} is not answered`, watched }
  }
  return settled.how === 'dropped'
    ? { state: 'never', say: `${name} was withdrawn`, watched }
    : { state: 'happened', say: `${name} is answered: ${settled.answer ?? settled.how}`, watched }
}

// One closed as done has no branch left, so it is on dev
function lookAtLanding({ name }: WaitTarget, sources: WaitSources, watched: Watched): WaitLook {
  const isLanded = sources.events.some((event) => {
    return event.type === 'work-landed' && event.work === name
  })
  const outcome = worksOf(sources.events).find((work) => {
    return work.handle === name
  })?.closed?.outcome
  if (isLanded || outcome === 'done') {
    return { state: 'happened', say: `${name} landed: it is on dev`, watched }
  }
  return outcome === 'given-up'
    ? { state: 'never', say: `${name} was given up`, watched }
    : { state: 'waiting', say: `${name} has not landed`, watched }
}
