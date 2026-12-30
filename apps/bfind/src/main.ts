import { parentPort } from 'node:worker_threads'

// Runs the command line, or the search of the contents where this script is
// started again as its thread. Each loads only what it runs
if (parentPort) {
  const asking = parentPort
  void import('./actions/search/content/serveContentSearch').then(({ serveContentSearch }) => {
    serveContentSearch(asking)
  })
} else {
  void Promise.all([import('./cli'), import('@bemoje/cli/runCli')]).then(([{ cli }, { runCli }]) => {
    // An error shows only its message, unless --debug
    return runCli(cli, {
      stack: (opts) => {
        return !!opts.debug
      },
    })
  })
}
