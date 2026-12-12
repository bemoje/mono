import { Command } from '@bemoje/cli/Command'
import { STATUS_TEXT } from './status/statusViews'
import { addEventCommands } from './commands/eventCommand'
import { closeWork } from './commands/pieceCommands'
import { endWorkCommand } from './commands/workContext'
import { foundPieces } from './commands/pieceCommands'
import { makeViews } from './status/statusViews'
import { newPaperPath } from './commands/pieceCommands'
import { openWork } from './commands/pieceCommands'
import { pieceLines } from './commands/pieceCommands'
import pkg from '../package.json' with { type: 'json' }
import { readLawBook } from './laws/lawBookFile'
import { runGit } from './git/runGit'
import { saveLawBook } from './laws/saveLawBook'
import { workContext } from './commands/workContext'

function printAttention(main: string): void {
  for (const line of endWorkCommand(main)) {
    console.error(line)
  }
}

/** The port the site is served at when none is given. */
const SITE_PORT = 5917

/** The command line of work: pieces of work, events, and the two views (README). */
export const cli = new Command('work')
  .setVersion(pkg.version)
  .setSummary(pkg.description)
  .setHelpSettings({ sortSubcommands: false })

  .addCommand('open', (cmd) => {
    return cmd
      .setSummary(
        'Open a piece of work, and print its names: its handle, its folder, the line a commit ends with.'
      )
      .addOption('--title <title>', { description: 'A short title: the handle is made of it, and never changes.' })
      .addOption('--design [file]', { description: 'Its design, as a path from the root.' })
      .addOption('--plan [file]', {
        description: 'Its plan, as a path from the root: its "### Task N: <title>" lines are the tasks.',
      })
      .addOption('--tasks [numbers...]', { description: "Which of the plan's tasks are its own; all when none." })
      .setAction((opts) => {
        const context = workContext()
        console.log(pieceLines(openWork(context, opts)).join('\n'))
        printAttention(context.main)
      })
  })

  .addCommand('close', (cmd) => {
    return cmd
      .setSummary('Close a piece of work.')
      .addOption('--work [piece]', { description: 'The piece, by any of its names. Not needed when one is open.' })
      .addOption('--given-up', { description: 'It was given up, not done.' })
      .setAction((opts) => {
        const context = workContext()
        const outcome = opts.givenUp ? 'given-up' : 'done'
        const piece = closeWork(context, opts.work, outcome)
        console.log(`${piece.handle} is closed: ${outcome}`)
        printAttention(context.main)
      })
  })

  .addCommand('find', (cmd) => {
    return cmd
      .setSummary('Print the open pieces of work, or those a word names, with all their names.')
      .addArgument('[word]', { description: 'A number (7, w-7), a handle, or a part of a title.' })
      .setAction((word) => {
        // An argument that is left out is not undefined
        const found = foundPieces(workContext(), typeof word === 'string' ? word : undefined)
        console.log(found.length > 0 ? found.flatMap(pieceLines).join('\n') : 'No piece of work is named.')
        process.exitCode = found.length > 0 ? 0 : 1
      })
  })

  .addCommand('file', (cmd) => {
    return cmd
      .setSummary(
        'Print the path of a new paper of a piece of work, its folders made, its name stamped with the time.'
      )
      .addOption('--name <name>', { description: 'The name of the file: notes.md, plan.md.' })
      .addOption('--work [piece]', { description: 'The piece, by any of its names. Not needed when one is open.' })
      .setAction((opts) => {
        console.log(newPaperPath(workContext(), opts))
      })
  })

  .addCommand('event', addEventCommands)

  .addCommand('views', (cmd) => {
    return cmd.setSummary('Make the text view again: .work/status.md.').setAction(() => {
      const { main } = workContext()
      makeViews(main, { run: runGit, laws: readLawBook(main).laws })
      console.log(STATUS_TEXT)
    })
  })

  .addCommand('serve', (cmd) => {
    return cmd
      .setSummary(
        'Serve the site, where the status is shown and the owner answers, records and makes laws. Until stopped.'
      )
      .addOption('--port [port]', { description: 'The port, on 127.0.0.1.', defaultValue: String(SITE_PORT) })
      .setAction(async (opts) => {
        const { main } = workContext()
        const { startWorkServer } = await import('./server/workServer')
        const { url } = await startWorkServer(main, { port: Number(opts.port), run: runGit })
        console.log(`The site: ${url}`)
      })
  })

  .addCommand('laws', (cmd) => {
    return cmd
      .setSummary('Write the laws as text for Claude (.claude/laws.md) from the law book (.claude/laws.json).')
      .setAction(async () => {
        const { main } = workContext()
        const written = await saveLawBook(main, readLawBook(main))
        console.log(written.join('\n'))
      })
  })
