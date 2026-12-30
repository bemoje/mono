import type { LockedPeer } from './LockedPeer'
import { parse } from 'yaml'

type YarnLockEntry = { resolution?: string; peerDependencies?: Record<string, string> }

const NAME_OF_RESOLUTION = /^(@[^/@]+\/[^@]+|[^@]+)@/

/**
 * The peer dependencies of every package that a lock file of Yarn installs, once for each package name, peer and
 * range. A workspace of the repo is left out: its peer range is its own.
 */
export function parseYarnLockfilePeers(lockfile: string): readonly LockedPeer[] {
  const entries = parse(lockfile) as Record<string, YarnLockEntry>
  const peers = new Map<string, LockedPeer>()
  for (const [key, { resolution, peerDependencies }] of Object.entries(entries)) {
    const name = key === '__metadata' || resolution?.includes('@workspace:') ? undefined : nameOf(resolution)
    for (const [peer, range] of Object.entries(name ? (peerDependencies ?? {}) : {})) {
      peers.set(`${name} ${peer} ${range}`, { package: name!, peer, range })
    }
  }
  return [...peers.values()]
}

function nameOf(resolution: string | undefined): string | undefined {
  return resolution?.match(NAME_OF_RESOLUTION)?.[1]
}
