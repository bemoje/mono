/**
 * The runner on its own, from a shell, with every default (./runner.ts):
 * `node --import tsx tools/tasks/cli.ts [runner flags] <task file> [its arguments] ...`. It is the only file that reads
 * the process: its command-line arguments, its streams, and Ctrl+C.
 */
import { createRunner } from './runner'

const stopController = new AbortController()
let interruptCount = 0
process.on('SIGINT', () => {
  interruptCount++
  if (interruptCount > 1) {
    process.exit(130)
  }
  process.stderr.write(
    '\nstopping: what runs is stopped as it allows (listensToStopSignal, isSafeToKill), what waits is not run (Ctrl+C again ends at once)\n'
  )
  stopController.abort()
})

process.exitCode = await createRunner().main(
  process.argv.slice(2),
  { stdout: (text) => process.stdout.write(`${text}\n`), stderr: (text) => process.stderr.write(`${text}\n`) },
  stopController.signal
)
