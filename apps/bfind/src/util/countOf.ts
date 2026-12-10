/** A number of things, with their name in the plural unless there is one: `1 file`, `3 files`, `2 matches`. */
export function countOf(count: number, one: string, many: string = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`
}
