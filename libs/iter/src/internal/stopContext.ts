/**
 * The context handed to a callback, by which it calls for a stop, and whether it did.
 */
export function stopContext(): { ctx: { stop: () => void }; isStopped: () => boolean } {
  let isStopped = false
  return {
    ctx: {
      stop: () => {
        isStopped = true
      },
    },
    isStopped: () => {
      return isStopped
    },
  }
}
