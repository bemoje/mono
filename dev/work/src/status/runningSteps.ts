import type { AgentStatus } from '../agents/agentStatus'
import type { ShownStep } from '../agents/agentSteps'
import type { WaitRun } from '../waits/waitRuns'
import type { WaitTarget } from '../waits/waitTargets'
import type { WaitWords } from '../agents/shellCommands'
import type { WaitSources } from '../waits/lookAtWait'
import { agentStateAt } from '../agents/agentStatus'
import { isSamePath } from '../isSamePath'
import { lookAtWait } from '../waits/lookAtWait'
import path from 'node:path'
import { stepDotOf } from '../agents/agentSteps'
import { waitTargetNamed } from '../waits/waitTargets'
import { waitTargetText } from '../waits/waitTargets'

/** What the steps of the running agents are made of. */
export type StepSources = WaitSources & {
  /** Those that last. */
  readonly waits: readonly WaitRun[]
}

/** The agents, each running one with its step, how long that has run, its dot and what it waits for. */
export function withRunningSteps(agents: readonly AgentStatus[], sources: StepSources): AgentStatus[] {
  return agents.map((agent) => {
    const isRunning = agentStateAt(agent, sources.now) === 'running'
    return isRunning ? { ...agent, step: shownStepOf(agent, sources) } : agent
  })
}

// One that has no step recorded thinks since its last sign
function shownStepOf(agent: AgentStatus, sources: StepSources): ShownStep {
  const step = sources.activity[agent.id]?.step
  const since = step?.since ?? agent.lastSignAt
  const ageMs = Math.max(0, sources.now - Date.parse(since))
  const target = step?.waitsFor && targetOf(step.waitsFor, sources)
  const isWaitOver = target !== undefined && lookAtWait(target, sources).state !== 'waiting'
  const dot = stepDotOf({ ageMs, isWaitOver })
  const wait = waitOf(agent, target && waitTargetText(target), sources)
  return {
    what: step?.what ?? 'thinking',
    since,
    ageMs,
    ...(dot ? { dot } : {}),
    ...(wait ? { wait: wait.target, waitSince: wait.startedAt } : {}),
  }
}

// None for words that name nothing: the command then fails at once
function targetOf(words: WaitWords, sources: StepSources): WaitTarget | undefined {
  try {
    return waitTargetNamed(words, sources.events)
  } catch {
    return undefined
  }
}

// The wait its step runs, else the one in its worktree, as one in the
// background is
function waitOf(agent: AgentStatus, stepTarget: string | undefined, sources: StepSources): WaitRun | undefined {
  const own = sources.waits.find((wait) => {
    return wait.target === stepTarget
  })
  const worktree = agent.worktree && path.join(sources.mainCheckout, agent.worktree)
  const inWorktree = sources.waits.find((wait) => {
    return Boolean(worktree) && isSamePath(wait.checkout, worktree ?? '')
  })
  return own ?? inWorktree
}
