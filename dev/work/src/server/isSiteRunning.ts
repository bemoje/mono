import type { IsAlive } from '../gates/gateRuns'
import { LOOPBACK } from './guard'
import { createConnection } from 'node:net'
import { isProcessAlive } from '../gates/processAlive'
import { readSiteRuns } from '../database/siteRunsTable'

/** Windows takes seconds to refuse a connection to a port nothing listens on: this bounds the wait. */
const ANSWER_WAIT_MS = 400

export type SiteProbe = {
  readonly isAlive: IsAlive
  readonly isListening: (port: number) => Promise<boolean>
}

const REAL_PROBE: SiteProbe = { isAlive: isProcessAlive, isListening: isPortListening }

/**
 * Whether a server of the site of `mainCheckout` runs: one recorded whose process is alive and whose port answers. A
 * killed server leaves its record, and another program may take its port.
 */
export async function isSiteRunning(mainCheckout: string, probe: SiteProbe = REAL_PROBE): Promise<boolean> {
  const alive = readSiteRuns(mainCheckout).filter((run) => {
    return probe.isAlive(run.pid)
  })
  const answers = await Promise.all(
    alive.map((run) => {
      return probe.isListening(run.port)
    })
  )
  return answers.includes(true)
}

function isPortListening(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ host: LOOPBACK, port, timeout: ANSWER_WAIT_MS })
    const answer = (isListening: boolean) => {
      socket.destroy()
      resolve(isListening)
    }
    socket.once('connect', () => {
      answer(true)
    })
    socket.once('timeout', () => {
      answer(false)
    })
    socket.once('error', () => {
      answer(false)
    })
  })
}
