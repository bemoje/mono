import { cli } from './cli'
import { putOpenInFront } from './util/putOpenInFront'
import { runCli } from '@bemoje/cli/runCli'

// An error shows only its message, unless --debug
void runCli(cli, {
  argv: putOpenInFront(cli, process.argv.slice(2)),
  stack: (opts) => {
    return !!opts.debug
  },
})
