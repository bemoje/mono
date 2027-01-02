import { Command } from '../../src/Command'
import { completion } from '../../src/completion'
import { fileURLToPath } from 'node:url'
import { runCli } from '../../src/runCli'

/** Choices that a shell would run as code, or cut into words, when they are not quoted. */
export const AWKWARD_CHOICES = [
  'two words',
  "it's",
  'curly\u2019quote',
  'say "hi"',
  '`echo tick`',
  '$(echo run)',
  '$HOME',
  '; echo run',
  '& echo run',
  'a|b<c>d',
  'a\nb',
  'tab\tbed',
  '\u00e9\u00fc \u2713',
  'a=b',
  'x:y',
  '!!',
  '{a,b}',
  '*',
  '~',
  '#x',
  '@x',
  '1kb',
  'a,b',
  '%PATH%',
  'C:\\dir\\',
  'end\n',
  '\u001B[31mred',
] as const

/** Creates an app with the plugin `completion` and something of each kind that Tab can complete. */
// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types -- the type of a command line is what it builds
export function completionApp() {
  return new Command('app')
    .use(completion())
    .addCommand('deploy', (cmd) => {
      return cmd
        .setSummary('Deploy it.')
        .addOption('-m, --mode <mode>', { required: false, choices: ['fast', 'safe'], description: 'How.' })
        .addOption('--value <value>', { required: false, choices: [...AWKWARD_CHOICES] })
        .addOption('-c, --color', { description: "Color 'it'\nin full." })
        .setAction((opts, ctx) => {
          ctx.logger.log(JSON.stringify(opts.value))
        })
    })
    .addCommand('destroy')
}

// a shell runs this file as the program of the app
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  void runCli(completionApp())
}
