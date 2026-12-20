/**
 * The `ctx` handed to a callback, and whether its `stop` was called.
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
