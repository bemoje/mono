import { parentPort } from 'node:worker_threads'

/**
 * The entry of bfind: its command line (cli.ts), or the search of the contents of files where it is started again as
 * that thread (`startContentSearchThread`). Each loads only what it runs.
 */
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
