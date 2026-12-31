/**
 * The summary at the end of a run over several workspaces: one line for each group that has any, in the order given,
 * with how many and their names: `built (2): @bemoje/string, @bemoje/table`.
 */
export function formatRunSummary(groups: readonly [label: string, names: string[]][]): string[] {
  return groups
    .filter(([, names]) => {
      return names.length
    })
    .map(([label, names]) => {
      return `${label} (${names.length}): ${names.join(', ')}`
    })
}
