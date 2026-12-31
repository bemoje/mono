import type { AgentStatus } from '../agents/agentStatus'
import type { ShownStep } from '../agents/agentSteps'
import type { WaitRun } from '../waits/waitRuns'
import type { WaitSources } from '../waits/lookAtWait'
import { agentStateAt } from '../agents/agentStatus'
import { agentsOfWaits } from './agentsOfWaits'
import { knownWaitTarget } from '../waits/waitTargets'
import { lookAtWait } from '../waits/lookAtWait'
import { stepDotOf } from '../agents/agentSteps'
import { waitTargetText } from '../waits/waitTargets'

/** What the steps of the running agents are made of. */
export type StepSources = WaitSources & {
  /** Those that last. */
  readonly waits: readonly WaitRun[]
}

/** The agents, each running one with its step, how long that has run, its dot and what it waits for. */
export function withRunningSteps(agents: readonly AgentStatus[], sources: StepSources): AgentStatus[] {
  const agentOfWait = agentsOfWaits(sources)
  return agents.map((agent) => {
    if (agentStateAt(agent, sources.now) !== 'running') {
      return agent
    }
    const waits = sources.waits.filter((wait) => {
      return agentOfWait.get(wait.seq) === agent.id
    })
    return { ...agent, step: shownStepOf(agent, waits, sources) }
  })
}

// One that has no step recorded thinks since its last sign
function shownStepOf(agent: AgentStatus, waits: readonly WaitRun[], sources: StepSources): ShownStep {
  const step = sources.activity[agent.id]?.step
  const since = step?.since ?? agent.lastSignAt
  const ageMs = Math.max(0, sources.now - Date.parse(since))
  const target = step?.waitsFor && knownWaitTarget(step.waitsFor, sources.events)
  const isWaitOver = target !== undefined && lookAtWait(target, sources).state !== 'waiting'
  const dot = stepDotOf({ ageMs, isWaitOver })
  const wait = waitOf(waits, target && waitTargetText(target))
  return {
    what: step?.what ?? 'thinking',
    since,
    ageMs,
    ...(dot ? { dot } : {}),
    ...(wait ? { wait: wait.target, waitSince: wait.startedAt } : {}),
  }
}

// Of its own, the one its step runs, else the newest, as one in the background
function waitOf(own: readonly WaitRun[], stepTarget: string | undefined): WaitRun | undefined {
  const ofStep = own.find((wait) => {
    return wait.target === stepTarget
  })
  return ofStep ?? own.at(-1)
}
