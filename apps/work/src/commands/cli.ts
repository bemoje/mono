import { Command } from '@bemoje/cli/Command'
import { STATUS_FILE } from '../status/statusFile'
import { addEventCommands } from './eventCommands'
import { closePiece } from './pieceCommands'
import { shownPiecesNamedBy } from './pieceCommands'
import { refreshStatus } from '../status/statusFile'
import { makePaperFolderAndPath } from './pieceCommands'
import { openPiece } from './pieceCommands'
import { pieceNameLines } from './pieceCommands'
import { recordGatePassed } from './gatePassed'
import { requireReadyToClose } from './pieceCommands'
import { writeBlankPlan } from './pieceCommands'
import { toError } from '@bemoje/object/toError'
import { refreshStatusAndPrintAttention } from './statusAfterCommand'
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
        'Open a piece of work, write its plan with the head to fill in, and print its names: its handle, its folder, its plan, the line a commit ends with.'
      )
      .addOption('--title <title>', { description: 'A short title: the handle is made of it, and never changes.' })
      .addOption('--tasks [numbers...]', { description: "Which of the plan's tasks are its own; all when none." })
      .addOption('--claude-review', {
        description: 'It is reviewed by Claude after its tasks. None unless given.',
      })
      .addOption('--owner-review', { description: 'The owner reviews it after its tasks. None unless given.' })
      .setAction((opts) => {
        const context = recordingContextIn()
        const piece = writeBlankPlan(context.mainCheckout, openPiece(context, opts), opts)
        console.log(pieceNameLines(piece).join('\n'))
        refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('close', (cmd) => {
    return cmd
      .setSummary('Close a piece of work: as done once every stage of its definition is, or as given up.')
      .addOption('--work [piece]', { description: 'The piece, by any of its names. Not needed when one is open.' })
      .addOption('--given-up', { description: 'It was given up, not done: it closes whatever its stage.' })
      .setAction((opts) => {
        const context = recordingContextIn()
        const outcome = opts.givenUp ? 'given-up' : 'done'
        if (outcome === 'done') {
          requireReadyToClose(context, opts.work)
        }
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
        const found = shownPiecesNamedBy(recordingContextIn(), typeof word === 'string' ? word : undefined)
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

  .addCommand('gate-passed', (cmd) => {
    return cmd
      .setSummary('Record that a gate passed, with what git says: the gate scripts of package.json run it.')
      .addArgument('<gate>', { description: 'precommit, prepush or prepublish.' })
      .setAction((gate) => {
        try {
          recordGatePassed(recordingContextIn(), String(gate))
        } catch (error) {
          // The gate passed: a pass that cannot be recorded does not fail it
          console.error(`The pass of ${String(gate)} is not recorded: ${toError(error).message}`)
        }
      })
  })

  .addCommand('views', (cmd) => {
    return cmd.setSummary('Make the status file again: .work/status.md.').setAction(() => {
      const { mainCheckout } = recordingContextIn()
      refreshStatus(mainCheckout, runGit)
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
