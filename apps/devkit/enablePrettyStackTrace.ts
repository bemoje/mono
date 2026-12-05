import { enablePrettyStackTrace } from 'published-stacktrace'

enablePrettyStackTrace()

// The published one only prints: with its listener node goes on after a crash and ends with exit code 0. Until the
// version that ends the process is the published one, a crash of devkit fails here.
process.once('uncaughtException', () => {
  process.exitCode = 1
  process.stderr.write('', () => process.exit(1))
})
