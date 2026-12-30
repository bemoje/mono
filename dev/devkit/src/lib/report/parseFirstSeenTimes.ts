/**
 * The time in ms of the first commit that added each file, or a file it was renamed from, out of the lines of
 * `git log --topo-order --reverse -M --diff-filter=AR --name-status --format=commit%x09%at`.
 */
export function parseFirstSeenTimes(lines: readonly string[]): Map<string, number> {
  const times = new Map<string, number>()
  let commitTime = 0
  for (const line of lines) {
    // an addition names one path, a rename the old one and the new one
    const [status, from, to = from] = line.split('\t')
    if (status === 'commit') {
      commitTime = Number(from) * 1000
    } else if (status) {
      times.set(to, Math.min(commitTime, times.get(from) ?? Infinity, times.get(to) ?? Infinity))
    }
  }
  return times
}
