import { Command } from '@bemoje/cli/Command'
import { runCli } from '../src/runCli'

const cli = new Command('greet')
  .addArgument('[name]', { description: 'Who to greet.', defaultValue: 'you' })
  .addOption('-d, --debug', { description: 'Print an error with its stack.' })
  .setAction((name) => {
    console.log(`Hello ${name}`)
  })

await runCli(cli, {
  stack: (opts) => {
    return Boolean(opts.debug)
  },
})
