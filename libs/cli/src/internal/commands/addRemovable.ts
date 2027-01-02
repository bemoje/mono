/**
 * Adds an entry to the end of a list, and returns the function that takes it out again. Call that function only once.
 */
export function addRemovable<T>(list: T[], entry: T): () => void {
  list.push(entry)
  return () => {
    // this takes out the last one, as another plugin may have added the same
    // entry before
    list.splice(list.lastIndexOf(entry), 1)
  }
}
