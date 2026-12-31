import type { Clock } from './waitRuns'
import type { WaitSources } from './lookAtWait'
import type { WrittenEvent } from '../events/writtenEvent'
import { readAllAgentActivity } from '../database/liveTable'
import { readEvents } from '../database/eventsTable'
import { readGateRuns } from '../database/gateRunsTable'

/** What the main checkout holds now of all that a wait asks, of the events given when they are read already. */
export function readWaitSources(
  mainCheckout: string,
  clock: Clock,
  events: readonly WrittenEvent[] = readEvents(mainCheckout)
): WaitSources {
  return {
    ...clock,
    mainCheckout,
    events,
    gateRuns: readGateRuns(mainCheckout),
    activity: readAllAgentActivity(mainCheckout),
  }
}
