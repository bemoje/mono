import type { StepSources } from './runningSteps'
import type { WaitCommand } from '../agents/agentActivity'
import type { WaitRun } from '../waits/waitRuns'
import { knownWaitTarget } from '../waits/waitTargets'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import { waitTargetText } from '../waits/waitTargets'

// The hook runs beside the command: its note may come after the wait's start
const NOTE_LATE_MS = secondsToMs(5)
// A wait starts this soon after its command, or later while that is the step
const START_WITHIN_MS = minutesToMs(1)

type NotedCommand = WaitCommand & { readonly agent: string; readonly isRunning: boolean }

/**
 * The agent that runs each wait, by the wait's number; none for a wait of the lead or of a shell of the owner's. A wait
 * does not know its agent, so it is told by the commands the hooks noted: each command starts the wait of its target
 * that began closest to it, and one wait at a time.
 */
export function agentsOfWaits(sources: StepSources): ReadonlyMap<number, string> {
  const commands = sources.waits.length > 0 ? notedCommandsOf(sources.activity) : []
  const pairs = sources.waits.flatMap((wait) => {
    return commands
      .filter((command) => {
        return isStartOf(command, wait, sources)
      })
      .map((command) => {
        return { wait, command, apartMs: Math.abs(Date.parse(wait.startedAt) - Date.parse(command.at)) }
      })
  })
  const agentOfWait = new Map<number, string>()
  const taken = new Set<NotedCommand>()
  for (const { wait, command } of pairs.toSorted((one, other) => {
    return one.apartMs - other.apartMs
  })) {
    if (!agentOfWait.has(wait.seq) && !taken.has(command)) {
      agentOfWait.set(wait.seq, command.agent)
      taken.add(command)
    }
  }
  return agentOfWait
}

function notedCommandsOf(activity: StepSources['activity']): NotedCommand[] {
  return Object.entries(activity).flatMap(([agent, { step, waitCommands = [] }]) => {
    return waitCommands.map((command) => {
      const isRunning = step?.what !== undefined && step.call === command.call
      return { ...command, agent, isRunning }
    })
  })
}

// The time first: naming a target reads the events
function isStartOf(command: NotedCommand, wait: WaitRun, sources: StepSources): boolean {
  const afterMs = Date.parse(wait.startedAt) - Date.parse(command.at)
  if (afterMs < -NOTE_LATE_MS || (!command.isRunning && afterMs > START_WITHIN_MS)) {
    return false
  }
  const target = knownWaitTarget(command.words, sources.events)
  return target !== undefined && waitTargetText(target) === wait.target
}
