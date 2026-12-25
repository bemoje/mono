import type { UnusedExports } from '../../repo/exports/UnusedExports'
import colors from 'ansi-colors'

/**
 * The text of what nothing uses (`getUnusedExports`): each workspace with something to show, with its exports imported
 * by nothing and its dead files, then the workspaces with nothing to show, and the counts of every workspace looked at.
 */
export function renderUnusedExports(looked: readonly UnusedExports[]): string {
  const found = looked.filter(hasSomethingToShow)
  const clean = looked.filter((one) => {
    return !hasSomethingToShow(one)
  })
  return [
    ...found.map(describeWorkspace),
    ...(clean.length
      ? [
          `Nothing to show in: ${clean
            .map(({ workspace }) => {
              return workspace.name
            })
            .join(', ')}`,
        ]
      : []),
    describeCounts(looked, found),
  ].join('\n')
}

function hasSomethingToShow({ unused, deadFiles }: UnusedExports): boolean {
  return unused.length > 0 || deadFiles.length > 0
}

function describeWorkspace({ workspace, exportCount, unused, deadFiles }: UnusedExports): string {
  const isLib = workspace.kind === 'lib'
  const published = workspace.isPrivate ? 'private' : 'published'
  const counted = isLib
    ? `${published}; ${unused.length} of ${exportCount} exports`
    : `${workspace.kind}, ${published}`
  return [
    `${colors.magenta(workspace.name)} ${colors.dim(`(${counted})`)}`,
    ...(unused.length
      ? [
          '  Imported by nothing but its own tests and the index:',
          ...unused.map(({ name, file }) => {
            return `    ${colors.yellow(name)} ${colors.dim(file)}`
          }),
        ]
      : []),
    ...(deadFiles.length
      ? [
          isLib
            ? '  Internal files that nothing uses but tests (dead code, for a published lib too):'
            : '  Files that nothing uses but its own tests (dead code):',
          ...deadFiles.map((file) => {
            return `    ${colors.dim(file)}`
          }),
        ]
      : []),
    '',
  ].join('\n')
}

function describeCounts(looked: readonly UnusedExports[], found: readonly UnusedExports[]): string {
  const sum = (pick: (one: UnusedExports) => number) => {
    return looked.reduce((total, one) => {
      return total + pick(one)
    }, 0)
  }
  const note = found.some(({ workspace, unused }) => {
    return !workspace.isPrivate && unused.length
  })
    ? 'A line of an export of a published lib is a question, not a verdict: it may be for users outside this repo.\n'
    : ''
  return `${note}${found.length} of ${looked.length} libs and apps have something to show: ${sum((one) => {
    return one.unused.length
  })} exports imported by nothing, of ${sum((one) => {
    return one.exportCount
  })} exports; ${sum((one) => {
    return one.deadFiles.length
  })} dead files.`
}
