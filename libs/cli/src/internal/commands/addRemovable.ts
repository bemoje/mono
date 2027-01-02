/** Adds the entry to the end of the list, and gives what takes it out again, to be called once at most. */
export function addRemovable<T>(list: T[], entry: T): () => void {
  list.push(entry)
  return () => {
    // the last: another plugin may have added the same one before
    list.splice(list.lastIndexOf(entry), 1)
  }
}
