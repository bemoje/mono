import { Command } from '@bemoje/cli/Command'
import { STATUS_FILE } from '../status/statusFile'
import { addEventCommands } from './eventCommands'
import { closePiece } from './pieceCommands'
import { foundPieces } from './pieceCommands'
import { pruneEventsAndWriteStatus } from '../status/statusFile'
import { makePaperFolderAndPath } from './pieceCommands'
import { openPiece } from './pieceCommands'
import { pieceNameLines } from './pieceCommands'
import { refreshStatusAndPrintAttention } from './recordingContext'
import pkg from '../../package.json' with { type: 'json' }
import { readLawBook } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'
import { saveLawBook } from '../laws/saveLawBook'
import { shownPiece } from '../pieces/papers'
import { recordingContextIn } from './recordingContext'
import { wholeNumberOfOption } from './wholeNumberOption'

const DEFAULT_SITE_PORT = 5917

/** The command line of work: pieces of work, events, the status file, the site and the laws. */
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
      .addOption('--tasks [numbers...]', { description: "Which of the plan's tasks are its own; all when none." })
      .setAction((opts) => {
        const context = recordingContextIn()
        console.log(pieceNameLines(openPiece(context, opts)).join('\n'))
        refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('close', (cmd) => {
    return cmd
      .setSummary('Close a piece of work.')
      .addOption('--work [piece]', { description: 'The piece, by any of its names. Not needed when one is open.' })
      .addOption('--given-up', { description: 'It was given up, not done.' })
      .setAction((opts) => {
        const context = recordingContextIn()
        const outcome = opts.givenUp ? 'given-up' : 'done'
        const piece = shownPiece(context.mainCheckout, closePiece(context, opts.work, outcome), runGit)
        console.log(pieceNameLines(piece).join('\n'))
        refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('find', (cmd) => {
    return cmd
      .setSummary('Print the open pieces of work, or those a word names, with all their names.')
      .addArgument('[word]', { description: 'A number (7, w-7), a handle, or a part of a title.' })
      .setAction((word) => {
        // An argument that is left out is not undefined
        const found = foundPieces(recordingContextIn(), typeof word === 'string' ? word : undefined)
        console.log(found.length > 0 ? found.flatMap(pieceNameLines).join('\n') : 'No piece of work is named.')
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
        console.log(makePaperFolderAndPath(recordingContextIn(), opts))
      })
  })

  .addCommand('event', addEventCommands)

  .addCommand('views', (cmd) => {
    return cmd.setSummary('Make the text view again: .work/status.md.').setAction(() => {
      const { mainCheckout } = recordingContextIn()
      pruneEventsAndWriteStatus(mainCheckout, { run: runGit, laws: readLawBook(mainCheckout).laws })
      console.log(STATUS_FILE)
    })
  })

  .addCommand('serve', (cmd) => {
    return cmd
      .setSummary(
        'Serve the site, where the status is shown and the owner answers, records and makes laws. Until stopped.'
      )
      .addOption('--port [port]', {
        description: 'The port, on 127.0.0.1.',
        defaultValue: String(DEFAULT_SITE_PORT),
      })
      .setAction(async (opts) => {
        const { mainCheckout } = recordingContextIn()
        const { startSiteServer } = await import('../server/siteServer')
        const { url } = await startSiteServer(mainCheckout, {
          port: wholeNumberOfOption('port', opts.port),
          run: runGit,
        })
        console.log(`The site: ${url}`)
      })
  })

  .addCommand('laws', (cmd) => {
    return cmd
      .setSummary('Write the laws as text for Claude (.claude/laws.md) from the law book (.claude/laws.json).')
      .setAction(async () => {
        const { mainCheckout } = recordingContextIn()
        const written = await saveLawBook(mainCheckout, readLawBook(mainCheckout))
        console.log(written.join('\n'))
      })
  })
