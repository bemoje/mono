import type { LibPlatform } from '../../repo/workspaces/LibPlatform'
import type { NodeTie } from './NodeTie'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { describeNodeTies } from './describeNodeTies'

/**
 * The platform each lib declares in its package.json (`"devkit": { "platform": "node" | "neutral" }`) against what
 * ties it to node. The report lists the libs declared node and those declared neutral, each tied one with its reasons;
 * the warnings have one for each lib that declares nothing, that it can be declared neutral today, or what ties it to
 * node; the failing names are the libs declared neutral that are tied to node, the undeclared names those that declare
 * nothing. A lib whose declaration is not valid is in none of them: its problem says what is wrong.
 */
export function describeLibPlatforms(
  workspaces: readonly Workspace[],
  /** What ties each lib to node, by the lib's name. */
  tiesOf: ReadonlyMap<string, readonly NodeTie[]>
): { report: string; warnings: string[]; failing: string[]; undeclared: string[] } {
  const declared = new Map<string, LibPlatform | undefined>()
  for (const ws of workspaces.filter((ws) => {
    return tiesOf.has(ws.name)
  })) {
    const { platform, problems } = ws.platform
    if (!problems.length) {
      declared.set(ws.name, platform)
    }
  }
  // Every lib asked of is a key of the map: only those were declared
  const isTied = (lib: string) => {
    return tiesOf.get(lib)!.length > 0
  }
  const libsWhere = (platform: LibPlatform | undefined, { tied }: { tied?: boolean } = {}) => {
    return [...declared]
      .filter(([, declaredPlatform]) => {
        return declaredPlatform === platform
      })
      .map(([lib]) => {
        return lib
      })
      .filter((lib) => {
        return tied === undefined || tied === isTied(lib)
      })
  }
  const withReasons = (lib: string, label = lib) => {
    return [
      label,
      ...describeNodeTies(tiesOf.get(lib)!).map((line) => {
        return `  ${line}`
      }),
    ]
  }

  // A lib that declares nothing counts as node
  const platformOf = (lib: string): LibPlatform => {
    return declared.get(lib) ?? 'node'
  }
  const failing = [...declared.keys()].filter((lib) => {
    return platformOf(lib) === 'neutral' && isTied(lib)
  })

  const node = libsWhere('node')
  const neutral = libsWhere('neutral')
  const report = [
    ...section(`Declared node (${node.length}):`, node),
    '',
    ...section(
      `Declared neutral (${neutral.length}):`,
      neutral.flatMap((lib) => {
        return isTied(lib) ? withReasons(lib, `✗ ${lib}`) : [`✓ ${lib}`]
      })
    ),
  ].join('\n')
  const warnings = [
    ...libsWhere(undefined, { tied: false }).map((lib) => {
      return `${lib} declares no platform. It is eligible today and can be declared neutral.`
    }),
    ...libsWhere(undefined, { tied: true }).map((lib) => {
      return withReasons(
        lib,
        `${lib} declares no platform, and is tied to node (TODO: declare it node, or clean it up):`
      ).join('\n')
    }),
  ]
  return { report, warnings, failing, undeclared: libsWhere(undefined) }
}

function section(heading: string, lines: readonly string[]): string[] {
  return [
    heading,
    ...(lines.length ? lines : ['none']).map((line) => {
      return `  ${line}`
    }),
  ]
}
