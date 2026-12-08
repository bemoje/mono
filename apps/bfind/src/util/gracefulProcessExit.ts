export function gracefulProcessExit(error?: string | Error, exitCode = 1): never {
  if (error) {
    console.error(error instanceof Error ? error.message : error)
  }
  process.exit(exitCode)
}
