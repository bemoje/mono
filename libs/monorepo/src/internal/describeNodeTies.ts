import type { NodeTie } from '../types/NodeTie'

/** The ties of a lib as lines to read: grouped by built-in, package and lib, one example chain for each package. */
export function describeNodeTies(ties: readonly NodeTie[]): string[] {
  const groupBy = <T extends NodeTie, K>(kind: T['kind'], keyOf: (tie: T) => K) => {
    const groups = new Map<K, T[]>()
    for (const tie of ties.filter((tie): tie is T => {
      return tie.kind === kind
    })) {
      groups.set(keyOf(tie), [...(groups.get(keyOf(tie)) ?? []), tie])
    }
    return [...groups]
  }
  const unique = (items: string[]) => {
    return [...new Set(items)]
  }

  const builtins = groupBy<Extract<NodeTie, { kind: 'builtin' }>, string>('builtin', (tie) => {
    return tie.builtin
  })
    .sort(([a], [b]) => {
      return a < b ? -1 : 1
    })
    .map(([builtin, group]) => {
      const files = unique(
        group.map((tie) => {
          return tie.file
        })
      ).map((file) => {
        return group.some((tie) => {
          return tie.file === file && !tie.typeOnly
        })
          ? file
          : `${file} (type only)`
      })
      return `built-in ${builtin}: ${files.join(', ')}`
    })

  const packages = groupBy<Extract<NodeTie, { kind: 'package' }>, string>('package', (tie) => {
    return tie.package
  }).flatMap(([name, group]) => {
    const files = unique(
      group.map((tie) => {
        return tie.file
      })
    ).length
    const shortest = group.reduce((a, b) => {
      return b.chain.length < a.chain.length ? b : a
    })
    return [
      `package ${name} reaches ${unique(
        group.map((tie) => {
          return tie.builtin
        })
      )
        .sort()
        .join(', ')}, imported by ${files} file${files === 1 ? '' : 's'}, e.g.:`,
      `  ${shortest.chain.join(' -> ')}`,
    ]
  })

  const diagnostics = ties.flatMap((tie) => {
    return tie.kind === 'typecheck'
      ? [`  ${tie.file}:${tie.line} ${tie.message.replaceAll(/\s*\n\s*/g, ' ')}`]
      : []
  })
  const typecheck = diagnostics.length ? ["does not typecheck without node's types:", ...diagnostics] : []

  const nodeTypes = ties.flatMap((tie) => {
    return tie.kind === 'node-types'
      ? [
          `node's types are loaded when it is typechecked, ${tie.referrers.length ? `referenced by ${tie.referrers.join(', ')}` : 'by a reference that could not be named'}`,
        ]
      : []
  })

  const libs = groupBy<Extract<NodeTie, { kind: 'lib' }>, string>('lib', (tie) => {
    return tie.lib
  }).map(([lib, group]) => {
    return `imports ${lib}, which is tied to node: ${unique(
      group.map((tie) => {
        return tie.file
      })
    ).join(', ')}`
  })

  return [...builtins, ...packages, ...typecheck, ...nodeTypes, ...libs]
}
