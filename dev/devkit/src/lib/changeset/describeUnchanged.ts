/** How many published workspaces have nothing unreleased, as a sentence. */
export function describeUnchanged(unchanged: number): string {
  return `${unchanged} more published workspace${unchanged === 1 ? ' has' : 's have'} nothing unreleased.`
}
