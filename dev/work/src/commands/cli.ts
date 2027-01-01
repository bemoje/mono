import { Command } from '@bemoje/cli/Command'
import { STATUS_FILE } from '../stateDirectory'
import { SPEC_FILE_NAME } from '../works/workNames'
import { addEventCommands } from './eventCommands'
import { addSubtask } from './subtaskCommand'
import { approvalPromptLines } from './approvalPromptLines'
import { backUpDatabase } from '../database/backUpDatabase'
import { closeWorkOrTask } from './closeCommands'
import { refreshStatus } from '../status/statusFile'
import { makePaperDirectoryAndPath } from './workCommands'
import { nameLinesOf } from './closeCommands'
import { onHoldWords } from '../works/holds'
import { openWork } from './openCommand'
import { giveUpWork } from './giveUpCommand'
import { landWork } from './landCommand'
import { subtaskModelText } from '../works/workDefinition'
import { workNameLines } from './workCommands'
import { dropQueued } from './queueCommands'
import { finishGate } from './gatePassed'
import { holdWorkOrTask } from './holdCommands'
import { queueItem } from './queueCommands'
import { startItem } from './startCommand'
import { runGate } from './runGate'
import { waitAsAsked } from './waitCommand'
import { requireMayClose } from './closeCommands'
import { shownNamedBy } from './closeCommands'
import { toError } from '@bemoje/fn/toError'
import { refreshStatusAndPrintAttention } from './statusAfterCommand'
import type { RecordingContext } from './recordingContext'
import type { WorkOrTask } from '../works/workOrTask'
import pkg from '../../package.json' with { type: 'json' }
import { readLawBook } from '../laws/lawBookFile'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import { LAWS_TEXT_FILE } from '../laws/lawsText'
import { SPECS_DIRECTORY } from '../works/waitingSpecs'
import { GATE_LOGS_DIRECTORY } from '../gates/gateLogs'
import { DATABASE_COPY_FILE } from '../database/backUpDatabase'
import { runGit } from '../git/runGit'
import { saveLawBook } from '../laws/saveLawBook'
import { recordingContextIn } from './recordingContext'
import { wholeNumberOfOption } from './wholeNumberOption'
import { writeNewSpec } from './workCommands'
import { followRunningGate } from './gateLog'
import { rewroteText } from './gateRewrote'
import { runInstallStep } from './gateInstall'
import { findMainCheckout } from '../git/mainCheckout'
import { worktreePathOf } from '../git/worktrees'
import { writeWorkingTree } from '../git/workingTree'

const DEFAULT_SITE_PORT = 5917

/** The command line of work: works, events, the status file, the site and the laws. */
export const cli = new Command('work')
  .setVersion(pkg.version)
  .setSummary(pkg.description)
  .setHelpSettings({ sortSubcommands: false })

  .addCommand('spec', (cmd) => {
    return cmd
      .setSummary(
        `Write a new spec of a work, ${SPECS_DIRECTORY}/<slug>.md, with the lines of its subtasks to fill in, and print its path. The owner and the lead write it; yarn work open --spec opens its work.`
      )
      .addOption('--title <title>', { description: 'A short title: the work is named by it.' })
      .setAction((opts) => {
        console.log(writeNewSpec(recordingContextIn().mainCheckout, opts.title))
      })
  })

  .addCommand('open', (cmd) => {
    return cmd
      .setSummary(
        "Open a work, with a worktree on a branch of its own from the local dev, installed: from a spec whose subtasks are a definition, which moves into the work's directory as spec.md; or by its title and text, which become its spec.md with one build. Its names are printed."
      )
      .addOption('--spec [file]', { description: 'The spec, as yarn work spec wrote it.' })
      .addOption('--title [title]', { description: 'With no spec: a short title, which the work is named by.' })
      .addOption('--text [text]', { description: 'With no spec: what is to be done, in a few lines.' })
      .addOption('--model [model]', { description: 'With no spec: the model of the sub agent that builds it.' })
      .addOption('--from [work-or-event]', {
        description:
          'What it came from: a work or a task by any of its names, a question as Q12, or the id of an event.',
      })
      .setAction(async (opts) => {
        const context = recordingContextIn()
        const work = await openWork(context, opts)
        const lines = [
          ...workNameLines(work),
          `  spec: ${work.directory}/${SPEC_FILE_NAME}`,
          `  worktree: ${worktreePathOf(context.mainCheckout, work.handle)}`,
        ]
        console.log(lines.join('\n'))
        refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('subtask', (cmd) => {
    return cmd
      .setSummary('Add a subtask to an open work, after the ones there: it is written into its spec.md.')
      .addArgument('<work>', { description: 'The work, by any of its names.' })
      .addOption('--add <line>', {
        description: 'The subtask, as its line of the spec has it after the number: "<title> (<kind>, <model>)".',
      })
      .setAction((name, opts) => {
        const context = recordingContextIn()
        const { work, subtask } = addSubtask(context, name, opts.add)
        console.log(`subtask ${subtask.n} of ${work.handle}: ${subtask.title} (${subtaskModelText(subtask)})`)
        refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('land', (cmd) => {
    return cmd
      .setSummary(
        'Land a work on dev and close it, from the main checkout: rebase its branch on dev, yarn prepush, fast-forward dev, push it, and remove the worktree and the branch, nothing forced. A work with an owner review gets dev merged in, and its pull request ready for the owner; once that is merged, run it again. One that stopped is run again, and goes on.'
      )
      .addArgument('<work>', { description: 'The work, by any of its names.' })
      .setAction(async (name) => {
        const context = recordingContextIn()
        console.log(nameLinesOf(await landWork(context, name)).join('\n'))
        refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('task', (cmd) => {
    return cmd
      .setSummary('Gone: yarn work open --title "..." --text "..." --model <model>.')
      .addOption('--title [title]', { description: 'Taken, and not used.' })
      .setAction(() => {
        throw new Error('yarn work task is gone: yarn work open --title "..." --text "..." --model <model>')
      })
  })

  .addCommand('close', (cmd) => {
    return cmd
      .setSummary(
        'Close a work as given up, or as done one whose branch is gone, once every subtask of its definition is: yarn work land closes a work whose branch is there. Or an open task, once no agent of it runs and a gate passed on its newest commit.'
      )
      .addArgument('[name]', {
        description:
          'The work or task, by any of its names (a bare number names a work). Not needed when one is open.',
      })
      .addOption('--given-up', {
        description:
          'It was given up, not done: it closes whatever its stage. Its worktree and branch go too when nothing would be lost with them.',
      })
      .addOption('--lose-commits', {
        description:
          'With --given-up, once the owner agreed to lose them: its worktree and branch go with the commits that dev lacks.',
      })
      .setAction(async (name, opts) => {
        const context = recordingContextIn()
        const closed = await closeAsAsked(context, name, opts)
        console.log(nameLinesOf(closed).join('\n'))
        refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('hold', (cmd) => {
    return cmd
      .setSummary(
        'Hold an open work or task until later: no sub agent starts on it, and no session is told to go on with it, before yarn work start. Held again, it waits for what is said now.'
      )
      .addArgument('<item>', {
        description: 'The work or task, by any of its names (a bare number names a work).',
      })
      .addOption('--until <until>', {
        description:
          'Until what: a date first (2026-12-19), or what it waits on. A session says when the date has come.',
      })
      .addOption('--starts-itself', {
        description: "Claude starts it once the date has come; without it, only on the owner's word.",
      })
      .setAction((item, opts) => {
        const context = recordingContextIn()
        const starts = opts.startsItself ? 'itself' : 'on-word'
        const held = holdWorkOrTask(context, item, { until: opts.until, starts })
        console.log(onHoldWords(held.handle, opts.until))
        refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('start', (cmd) => {
    return cmd
      .setSummary(
        'Start what waits: end the hold of a work or a task, or print the words that start a queued item and mark it started.'
      )
      .addArgument('<item>', { description: 'The held work or task, or the queued item, by any of its names.' })
      .addOption('--as [work-or-task]', {
        description: 'Of a queued item: the open work it became. It closes with that one.',
      })
      .setAction((item, opts) => {
        const context = recordingContextIn()
        const as = typeof opts.as === 'string' ? { as: opts.as } : {}
        console.log(startItem(context, { name: item, ...as }).join('\n'))
        refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('queue', (cmd) => {
    return cmd
      .setSummary(
        'Queue a thing to do later that has no spec yet. Its handle is printed; yarn work start starts it.'
      )
      .addOption('--title <title>', { description: 'A short title: the handle is made of it, and never changes.' })
      .addOption('--start <words>', {
        description:
          'The words that start it: a slash command (in Git Bash with a space before its slash), or a sentence.',
      })
      .setAction((opts) => {
        const context = recordingContextIn()
        const { handle, title } = queueItem(context, { title: opts.title, start: opts.start })
        console.log(`${handle}: ${title}`)
        refreshStatusAndPrintAttention(context.mainCheckout)
      })
  })

  .addCommand('drop', (cmd) => {
    return cmd
      .setSummary('Drop a queued item that will not be done.')
      .addArgument('<item>', { description: 'The queued item, by any of its names (b-7).' })
      .setAction((item) => {
        const context = recordingContextIn()
        console.log(`${dropQueued(context, item).handle} is dropped`)
        refreshStatusAndPrintAttention(context.mainCheckout)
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
      .setSummary('Print the path of a new paper of a work, its directories made, its name stamped with the time.')
      .addOption('--name <name>', { description: 'The name of the file: notes.md, plan.md.' })
      .addOption('--work [work]', { description: 'The work, by any of its names. Not needed when one is open.' })
      .setAction((opts) => {
        console.log(makePaperDirectoryAndPath(recordingContextIn(), opts))
      })
  })

  .addCommand('event', addEventCommands)

  .addCommand('wait', (cmd) => {
    return cmd
      .setSummary(
        'Return the moment something happens, at once when it has, saying what in one line. Exit code 0 when it happened, 1 when it can no longer happen, 3 past the limit.'
      )
      .addArgument('<what>', {
        description:
          'gate: no gate runs in the work; agent: no agent of the work runs; answer: the question is answered; landed: the work is on dev.',
      })
      .addArgument('<name>', {
        description: 'A work by any of its names, dev for gate and agent, or a question as Q12.',
      })
      .addOption('--limit [time]', { description: 'A number with s, m or h.', defaultValue: '10m' })
      .setAction(async (what, name, opts) => {
        const limit = String(opts.limit)
        const { say, exitCode } = await waitAsAsked({ what: String(what), name: String(name), limit })
        console.log(say)
        process.exitCode = exitCode
      })
  })

  .addCommand('gate', (cmd) => {
    return cmd
      .setSummary(
        `Run a gate: bash scripts/<gate>.sh with the flags, print what it says, write all of it to a log under ${GATE_LOGS_DIRECTORY}/, stop a step past its limit, and give its exit code. The gate scripts of the root run it.`
      )
      .addArgument('<gate>', { description: 'precommit, prepush or prepublish.' })
      .addArgument('[flags...]', {
        description: "The gate's flags, handed on: --debug.",
      })
      .setFirstArgumentEndsOptions()
      .setAction(async (gate, flags) => {
        process.exitCode = await runGate(String(gate), flags)
      })
  })

  .addCommand('gate-install', (cmd) => {
    return cmd
      .setSummary('Run yarn install as a step of a gate: a gate script that installs runs it.')
      .addOption('-c, --check-cache', { description: 'Fetch what the cache holds again, and compare.' })
      .setAction(async (opts) => {
        await runInstallStep(opts.checkCache ? ['--check-cache'] : [])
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

  .addCommand('gate-rewrote', (cmd) => {
    return cmd
      .setSummary('Print the files the steps of a gate rewrote: a gate script runs it after them.')
      .addArgument('<before-tree>', { description: 'What gate-tree printed before those steps.' })
      .addArgument('<after-tree>', { description: 'What it printed after them.' })
      .setAction((before, after) => {
        try {
          const text = rewroteText({ before: String(before), after: String(after) })
          if (text) {
            console.log(text)
          }
        } catch (error) {
          // The gate goes on: this only says what changed
          console.error(`What was rewritten is not known: ${toError(error).message}`)
        }
      })
  })

  .addCommand('gate-log', (cmd) => {
    return cmd
      .setSummary(
        'Print the log of the gate that runs now and follow it until the run ends. With none running, name the kept log of the last failed run.'
      )
      .addArgument('[work]', { description: 'The work whose gate it is; with none, the newest of any.' })
      .setAction(async (work) => {
        const name = work === undefined ? undefined : String(work)
        await followRunningGate(findMainCheckout(process.cwd(), runGit), name)
      })
  })

  .addCommand('backup-database', (cmd) => {
    return cmd
      .setSummary(`Copy the database to ${DATABASE_COPY_FILE}, which git can hold: yarn dk backup runs it.`)
      .setAction(() => {
        try {
          backUpDatabase(findMainCheckout(process.cwd(), runGit))
        } catch (error) {
          // The backup of the repo warns with this line
          console.error(`error: ${toError(error).message}`)
          process.exitCode = 1
        }
      })
  })

  .addCommand('views', (cmd) => {
    return cmd
      .setSummary(`Make the status file again: ${STATUS_FILE}. Print how to ask the owner reviews that are due.`)
      .setAction(() => {
        const { mainCheckout } = recordingContextIn()
        refreshStatus(mainCheckout, runGit)
        console.log(STATUS_FILE)
        for (const line of approvalPromptLines(mainCheckout)) {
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
        type: 'number',
        description: 'The port, on 127.0.0.1.',
        defaultValue: DEFAULT_SITE_PORT,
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
      .setSummary(`Write the laws as text for Claude (${LAWS_TEXT_FILE}) from the law book (${LAW_BOOK_FILE}).`)
      .setAction(async () => {
        const { mainCheckout } = recordingContextIn()
        const written = await saveLawBook(mainCheckout, readLawBook(mainCheckout))
        console.log(written.join('\n'))
      })
  })

async function closeAsAsked(
  context: RecordingContext,
  name: string | undefined,
  opts: { readonly givenUp?: boolean; readonly loseCommits?: boolean }
): Promise<WorkOrTask> {
  if (opts.givenUp) {
    return await giveUpWork(context, { name, losesCommits: Boolean(opts.loseCommits) })
  }
  if (opts.loseCommits) {
    throw new Error('--lose-commits goes with --given-up')
  }
  requireMayClose(context, name)
  return closeWorkOrTask(context, { name, outcome: 'done' })
}
