// It does nothing: what Ctrl+C ends is the child's to decide (vitest in watch mode), not this process
const leaveSigintToChild = () => {}

/** This process does not end on Ctrl+C until the returned function is called: a listener of SIGINT keeps it. */
export default function keepThisProcessFromEndingOnCtrlC(): () => void {
  process.on('SIGINT', leaveSigintToChild)
  return () => {
    return process.off('SIGINT', leaveSigintToChild)
  }
}
