import type { AnyCommand } from './internal/commands/AnyCommand'
import type { Command } from './Command'
import type { CompletionApi } from './types/CompletionApi'
import type { CompletionSettings } from './types/CompletionSettings'
import type { CompletionShell } from './types/CompletionShell'
import type { Options } from './types/Options'
import type { PluginBuilder } from './types/PluginBuilder'
import type { PluginApis } from './types/PluginApis'
import type { SubCommands } from './types/SubCommands'
import { COMPLETION_SETUPS } from './internal/completion/COMPLETION_SETUPS'
import { findCompletionCandidates } from './internal/completion/findCompletionCandidates'
import { installBlock } from './internal/completion/profile/installBlock'
import { listTextsOf } from './internal/completion/listTextsOf'
import type { ProfileRequest } from './internal/completion/profile/ProfileRequest'
import { uninstallBlock } from './internal/completion/profile/uninstallBlock'

// the app has no plugin of this name yet
type PluginApisBefore = PluginApis & { completion?: never }

const SHELLS = ['bash', 'powershell'] as const satisfies readonly CompletionShell[]

/**
 * The plugin that completes commands, options and choices when the user presses Tab in PowerShell or bash. Use it on
 * the root of the app.
 *
 * ```ts
 * cli.use(completion())
 * ```
 *
 * It adds the command `completion`. The user runs `app completion install bash` once, which adds a line to the profile
 * of the shell, and `app completion uninstall bash` takes it out again. The line loads a script, which completes the
 * app by its name and by its aliases.
 *
 * At each Tab the script asks the app itself for the candidates, so they always fit the version that is installed.
 */
export function completion(
  settings: CompletionSettings = {}
): <O extends Options, S extends SubCommands, P extends PluginApisBefore>(
  cli: Command<[], O, S, P>,
  pluginBuilder: PluginBuilder<[], O, S, P>
) => Command<[], O, S, P & { completion: CompletionApi }> {
  return <O extends Options, S extends SubCommands, P extends PluginApisBefore>(
    cli: Command<[], O, S, P>,
    pluginBuilder: PluginBuilder<[], O, S, P>
  ) => {
    const api: CompletionApi = {
      candidates: (argv) => {
        return findCompletionCandidates(cli, argv)
      },
      script: (shell) => {
        const completing = COMPLETION_SETUPS[shell].script([cli.name, ...cli.aliases])
        return settings.addedScript ? `${settings.addedScript(shell)}\n${completing}` : completing
      },
    }
    const withCompletion = pluginBuilder.mount('completion', api)
    pluginBuilder.onSetup(() => {
      addCompletionCommands(cli, api, settings)
    })
    return withCompletion
  }
}

function addCompletionCommands(cli: AnyCommand, api: CompletionApi, settings: CompletionSettings): void {
  const { formerName, description = [] } = settings
  const { summary = `Have Tab complete ${cli.name} in PowerShell or bash.` } = settings
  cli.addCommand('completion', (cmd) => {
    cmd.setSummary(summary).setDescription(...description)
    addPrintCommand(cmd, cli.name, api)
    addInstallCommand(cmd, cli, formerName)
    addUninstallCommand(cmd, cli, formerName)
    addShellCommands(cmd, api)
    addCandidatesCommand(cmd, api)
    return cmd
  })
  if (formerName !== undefined) {
    // a profile may still have a line that runs this name when a shell starts
    cli.addCommand(formerName, (cmd) => {
      cmd.setHideFromHelp().setSummary('The name that completion had before.')
      addShellCommands(cmd, api)
      addInstallCommand(cmd, cli, formerName)
      return cmd
    })
  }
}

function addPrintCommand(cmd: AnyCommand, name: string, api: CompletionApi): void {
  const profiles = SHELLS.flatMap((shell) => {
    const { title, profile, profileLines } = COMPLETION_SETUPS[shell]
    return ['', `${title}, ${profile}:`, profileLines(name, `completion print ${shell}`)[0]]
  })
  cmd.addCommand('print', (sub) => {
    return (
      sub
        .setSummary('Print what the line in the profile loads.')
        .setDescription(`${name} completion install <shell> puts this line into the profile:`, ...profiles)
        // a wrapped line cannot be copied
        .setHelpSettings({ minWidthToWrap: Number.POSITIVE_INFINITY })
        .addArgument('<shell>', { description: 'The shell.', choices: [...SHELLS] })
        .setAction((shell, _opts, ctx) => {
          ctx.logger.log(api.script(shell as CompletionShell))
        })
    )
  })
}

// An earlier version printed the script with `completion <shell>`, and a
// profile may still run that
function addShellCommands(cmd: AnyCommand, api: CompletionApi): void {
  for (const shell of SHELLS) {
    cmd.addCommand(shell, (sub) => {
      return sub
        .setHideFromHelp()
        .setSummary(`Print what the line in the profile of ${COMPLETION_SETUPS[shell].title} loads.`)
        .setAction(
          (ctx) => {
            ctx.logger.log(api.script(shell))
          },
          { onlyCtx: true }
        )
    })
  }
}

function addInstallCommand(cmd: AnyCommand, cli: AnyCommand, formerName: string | undefined): void {
  addProfileCommand(cmd, cli, formerName, {
    name: 'install',
    summary: 'Add the line to the profile, after asking.',
    yes: 'Add it without asking.',
    change: installBlock,
  })
}

function addUninstallCommand(cmd: AnyCommand, cli: AnyCommand, formerName: string | undefined): void {
  addProfileCommand(cmd, cli, formerName, {
    name: 'uninstall',
    summary: 'Take the line out of the profile, after asking.',
    yes: 'Take it out without asking.',
    change: uninstallBlock,
  })
}

function addProfileCommand(
  cmd: AnyCommand,
  cli: AnyCommand,
  formerName: string | undefined,
  command: { name: string; summary: string; yes: string; change: (request: ProfileRequest) => Promise<void> }
): void {
  cmd.addCommand(command.name, (sub) => {
    return (
      sub
        .setSummary(command.summary)
        .addArgument('<shell>', { description: 'The shell.', choices: [...SHELLS] })
        // a config file or a variable must not choose the file, nor answer the
        // question for good
        .addOption('--profile <file>', {
          description: 'The profile, when it is not the default one.',
          required: false,
          hideFromConfig: true,
        })
        .addOption('-y, --yes', { description: command.yes, hideFromConfig: true })
        .setAction((shell, opts, ctx) => {
          return command.change({
            app: { names: [cli.name, ...cli.aliases], formerName },
            shell: shell as CompletionShell,
            profile: opts.profile as string | undefined,
            yes: opts.yes as boolean | undefined,
            logger: ctx.logger,
          })
        })
    )
  })
}

// The scripts call this command. Its work is the action of an option, because
// no middleware runs around that, and it also runs when the command line has
// errors
function addCandidatesCommand(cmd: AnyCommand, api: CompletionApi): void {
  cmd.addCommand('candidates', (sub) => {
    return (
      sub
        .setHideFromHelp()
        // a script passes this option when it knows the third field; an older
        // one would take that field for a part of the second
        .addOption('--menu-width <columns>', {
          required: false,
          type: 'number',
          hideFromHelp: true,
          hideFromConfig: true,
        })
        .addOption('--at-tab <shell>', {
          required: false,
          hideFromHelp: true,
          action: (ctx) => {
            const menuWidth = ctx.opts.menuWidth as number | undefined
            // what was typed comes after the shell, and after the width if
            // there is one
            const handed = ctx.argv.slice(menuWidth === undefined ? 2 : 4)
            printCandidates(api, ctx.argv[1] as CompletionShell, handed, menuWidth)
          },
        })
    )
  })
}

// Each candidate is a line of percent-encoded fields with a tab between them:
// the text, the description and, when the width of the menu is given, what the
// menu shows
function printCandidates(
  api: CompletionApi,
  shell: CompletionShell,
  handed: readonly string[],
  menuWidth: number | undefined
): void {
  try {
    const candidates = api.candidates(COMPLETION_SETUPS[shell].argvOf(handed))
    const listTexts = menuWidth === undefined ? [] : listTextsOf(candidates, menuWidth)
    const lines = candidates.map(({ text, description }, index) => {
      const oneLine = description.replaceAll(/\s+/g, ' ')
      const fields = [text, oneLine, ...listTexts.slice(index, index + 1)]
      return `${fields.map(encodeURIComponent).join('\t')}\n`
    })
    // the logger may add something, which the script would take for a candidate
    process.stdout.write(lines.join(''))
  } catch {
    // Tab shows no error: without candidates, the shell completes file names
  }
}
