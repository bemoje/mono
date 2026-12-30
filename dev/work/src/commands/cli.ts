import { Command } from '@bemoje/cli/Command'
import { STATUS_FILE } from '../status/statusFile'
import { SPEC_FILE_NAME } from '../works/workNames'
import { addEventCommands } from './eventCommands'
import { approvalPromptLines } from './approvalPromptLines'
import { backUpDatabase } from '../database/backUpDatabase'
import { closeWorkOrTask } from './closeCommands'
import { refreshStatus } from '../status/statusFile'
import { makePaperFolderAndPath } from './workCommands'
import { nameLinesOf } from './closeCommands'
import { openTask } from './taskCommands'
import { openWorkFromSpec } from './workCommands'
import { workNameLines } from './workCommands'
import { finishGate } from './gatePassed'
import { runGate } from './runGate'
import { requireMayClose } from './closeCommands'
import { shownNamedBy } from './closeCommands'
import { taskNameLines } from './taskCommands'
import { toError } from '@bemoje/fn/toError'
import { refreshStatusAndPrintAttention } from './statusAfterCommand'
import pkg from '../../package.json' with { type: 'json' }
import { readLawBook } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'
import { saveLawBook } from '../laws/saveLawBook'
import { recordingContextIn } from './recordingContext'
import { wholeNumberOfOption } from './wholeNumberOption'
import { writeNewSpec } from './workCommands'
import { followGateLogs } from './gateLog'
import { findMainCheckout } from '../git/mainCheckout'
import { writeWorkingTree } from '../git/workingTree'

const DEFAULT_SITE_PORT = 5917

/** The command line of work: works and tasks, events, the status file, the site and the laws. */
export const cli = new Command('work')
  .setVersion(pkg.version)
  .setSummary(pkg.description)
  .setHelpSettings({ sortSubcommands: false })

  .addCommand('spec', (cmd) => {
    return cmd
      .setSummary(
        'Write a new spec of a work, .work/specs/<slug>.md, with the lines of its subtasks to fill in, and print its path. The owner and the lead write it; yarn work open --spec opens its work once the owner said yes.'
      )
      .addOption('--title <title>', { description: 'A short title: the work is named by it.' })
      .setAction((opts) => {
        console.log(writeNewSpec(recordingContextIn().mainCheckout, opts.title))
      })
  })

  .addCommand('open', (cmd) => {
    return cmd
      .setSummary(
        "Open a work from its spec: its subtasks must be a definition. The spec moves into the work's folder as spec.md; its names are printed."
      )
      .addOption('--spec <file>', {
        description: 'The spec, as yarn work spec wrote it and the owner approved it.',
      })
      .setAction(async (opts) => {
        const context = recordingContextIn()
        const work = openWorkFromSpec(context, opts.spec)
        console.log([...workNameLines(work), `  spec: ${work.folder}/${SPEC_FILE_NAME}`].join('\n'))
        await refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('task', (cmd) => {
    return cmd
      .setSummary(
        'Open a task: a thing done right away, with no spec, of no work. Its folder is made; its names are printed.'
      )
      .addOption('--title <title>', { description: 'A short title: the handle is made of it, and never changes.' })
      .setAction(async (opts) => {
        const context = recordingContextIn()
        console.log(taskNameLines(openTask(context, { title: opts.title })).join('\n'))
        await refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('close', (cmd) => {
    return cmd
      .setSummary(
        'Close a work or a task: as done, a work once every subtask of its definition is, a task once no agent of it runs and a gate passed on its newest commit; or as given up.'
      )
      .addArgument('[name]', {
        description:
          'The work or task, by any of its names (a bare number names a work). Not needed when one is open.',
      })
      .addOption('--given-up', { description: 'It was given up, not done: it closes whatever its stage.' })
      .setAction(async (name, opts) => {
        const context = recordingContextIn()
        const outcome = opts.givenUp ? 'given-up' : 'done'
        if (outcome === 'done') {
          requireMayClose(context, name)
        }
        const closed = closeWorkOrTask(context, { name, outcome })
        console.log(nameLinesOf(closed).join('\n'))
        await refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('find', (cmd) => {
    return cmd
      .setSummary('Print the open works and tasks, or those a word names, with all their names.')
      .addArgument('[word]', { description: 'A number (7, w-7, t-7), a handle, or a part of a title.' })
      .setAction((word) => {
        const found = shownNamedBy(recordingContextIn(), word)
        console.log(found.length > 0 ? found.flatMap(nameLinesOf).join('\n') : 'No work or task is named.')
        process.exitCode = found.length > 0 ? 0 : 1
      })
  })

  .addCommand('file', (cmd) => {
    return cmd
      .setSummary('Print the path of a new paper of a work, its folders made, its name stamped with the time.')
      .addOption('--name <name>', { description: 'The name of the file: notes.md, plan.md.' })
      .addOption('--work [work]', { description: 'The work, by any of its names. Not needed when one is open.' })
      .setAction((opts) => {
        console.log(makePaperFolderAndPath(recordingContextIn(), opts))
      })
  })

  .addCommand('event', addEventCommands)

  .addCommand('gate', (cmd) => {
    return cmd
      .setSummary(
        'Run a gate: bash <folder>/<gate>.sh with the flags, its output and its exit code, recorded in .work/work.db while it runs and how it ended. The gate scripts of package.json run it.'
      )
      .addOption('--scripts <folder>', {
        description: 'The folder of the gate scripts, from the root. Before the gate.',
      })
      .addArgument('<gate>', { description: 'precommit, prepush or prepublish.' })
      .addArgument('[flags...]', {
        description: "The gate's flags, handed on: -q or --quiet, --no-color, --debug.",
      })
      .setFirstArgumentEndsOptions()
      .setAction(async (gate, flags, opts) => {
        process.exitCode = await runGate(String(gate), { folder: opts.scripts, flags })
      })
  })

  .addCommand('gate-tree', (cmd) => {
    return cmd
      .setSummary(
        'Print the tree of what is in the checkout: a gate script takes it before its checks, for gate-passed.'
      )
      .setAction(() => {
        try {
          console.log(writeWorkingTree(process.cwd()))
        } catch (error) {
          // No tree, so gate-passed records no pass: the checks still run
          console.error(`The tree is not taken: ${toError(error).message}`)
        }
      })
  })

  .addCommand('gate-passed', (cmd) => {
    return cmd
      .setSummary(
        'Record that a gate passed, with what git says, unless the tree changed while it checked: then it fails.'
      )
      .addArgument('<gate>', { description: 'precommit, prepush or prepublish.' })
      .addArgument('<checked-tree>', { description: 'What gate-tree printed before the checks.' })
      .setAction((gate, checkedTree) => {
        process.exitCode = finishGate({ gate: String(gate), checkedTree: String(checkedTree) }, recordingContextIn)
      })
  })

  .addCommand('gate-log', (cmd) => {
    return cmd
      .setSummary(
        'Print the newest gate log under .work/ and follow it as it grows, and a newer one when it starts. Until Ctrl+C.'
      )
      .setAction(() => {
        followGateLogs(findMainCheckout(process.cwd(), runGit), (text) => {
          process.stdout.write(text)
        })
      })
  })

  .addCommand('backup-database', (cmd) => {
    return cmd
      .setSummary('Copy the database to .work/work.backup.db, which git can hold: yarn dk backup runs it.')
      .setAction(() => {
        try {
          backUpDatabase(findMainCheckout(process.cwd(), runGit))
        } catch (error) {
          // yarn dk backup warns with this line
          console.error(`error: ${toError(error).message}`)
          process.exitCode = 1
        }
      })
  })

  .addCommand('views', (cmd) => {
    return cmd
      .setSummary('Make the status file again: .work/status.md. Print how to ask the owner reviews that are due.')
      .setAction(async () => {
        const { mainCheckout } = recordingContextIn()
        refreshStatus(mainCheckout, runGit)
        console.log(STATUS_FILE)
        for (const line of await approvalPromptLines(mainCheckout)) {
          console.error(line)
        }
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
