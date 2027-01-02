import type { AnyCommand } from './internal/commands/AnyCommand'
import type { Command } from './Command'
import type { CompletionPlugin } from './types/CompletionPlugin'
import type { CompletionSettings } from './types/CompletionSettings'
import type { CompletionShell } from './types/CompletionShell'
import type { Options } from './types/Options'
import type { PluginBuilder } from './types/PluginBuilder'
import type { Plugins } from './types/Plugins'
import type { SubCommands } from './types/SubCommands'
import { COMPLETION_SETUPS } from './internal/completion/COMPLETION_SETUPS'
import { findCompletionCandidates } from './internal/completion/findCompletionCandidates'
import { installBlock } from './internal/completion/profile/installBlock'
import { listTextsOf } from './internal/completion/listTextsOf'
import type { ProfileRequest } from './internal/completion/profile/ProfileRequest'
import { uninstallBlock } from './internal/completion/profile/uninstallBlock'

// the name that the plugin takes is free
type PluginsBefore = Plugins & { completion?: never }

const SHELLS = ['bash', 'powershell'] as const satisfies readonly CompletionShell[]

/**
 * The plugin of the root of a CLI whose commands, flags and choices Tab completes in PowerShell and bash, from the
 * commands as they are at that moment. It adds the command completion, which prints the script of a shell, and puts
 * the line that loads it into the profile of the shell and takes it out again. The script completes the app by its
 * name and its aliases.
 */
export function completion(
  settings: CompletionSettings = {}
): <O extends Options, S extends SubCommands, P extends PluginsBefore>(
  cli: Command<[], O, S, P>,
  pluginBuilder: PluginBuilder<[], O, S, P>
) => Command<[], O, S, P & { completion: CompletionPlugin }> {
  return <O extends Options, S extends SubCommands, P extends PluginsBefore>(
    cli: Command<[], O, S, P>,
    pluginBuilder: PluginBuilder<[], O, S, P>
  ) => {
    const plugin: CompletionPlugin = {
      candidates: (words) => {
        return findCompletionCandidates(cli, words)
      },
      script: (shell) => {
        const completing = COMPLETION_SETUPS[shell].script([cli.name, ...cli.aliases])
        return settings.addedScript ? `${settings.addedScript(shell)}\n${completing}` : completing
      },
    }
    const withCompletion = pluginBuilder.mount('completion', plugin)
    pluginBuilder.onSetup(() => {
      addCompletionCommands(cli, plugin, settings)
    })
    return withCompletion
  }
}

function addCompletionCommands(cli: AnyCommand, plugin: CompletionPlugin, settings: CompletionSettings): void {
  const { formerName, description = [] } = settings
  const { summary = `Have Tab complete ${cli.name} in PowerShell or bash.` } = settings
  cli.addCommand('completion', (cmd) => {
    cmd.setSummary(summary).setDescription(...description)
    addPrintCommand(cmd, cli.name, plugin)
    addInstallCommand(cmd, cli, formerName)
    addUninstallCommand(cmd, cli, formerName)
    addShellCommands(cmd, plugin)
    addCandidatesCommand(cmd, plugin)
    return cmd
  })
  if (formerName !== undefined) {
    // a line of a profile runs it at every start of a shell
    cli.addCommand(formerName, (cmd) => {
      cmd.setHideFromHelp().setSummary('The name that completion had before.')
      addShellCommands(cmd, plugin)
      addInstallCommand(cmd, cli, formerName)
      return cmd
    })
  }
}

function addPrintCommand(cmd: AnyCommand, name: string, plugin: CompletionPlugin): void {
  const profiles = SHELLS.flatMap((shell) => {
    const { title, profile, profileLines } = COMPLETION_SETUPS[shell]
    return ['', `${title}, ${profile}:`, profileLines(name, `completion print ${shell}`)[0]]
  })
  cmd.addCommand('print', (sub) => {
    return (
      sub
        .setSummary('Print what the line in the profile loads.')
        .setDescription(`${name} completion install <shell> puts this line into the profile:`, ...profiles)
        // a line that is wrapped cannot be copied
        .setHelpSettings({ minWidthToWrap: Number.POSITIVE_INFINITY })
        .addArgument('<shell>', { description: 'The shell.', choices: [...SHELLS] })
        .setAction((shell, _opts, ctx) => {
          ctx.logger.log(plugin.script(shell as CompletionShell))
        })
    )
  })
}

// print by the words of before
function addShellCommands(cmd: AnyCommand, plugin: CompletionPlugin): void {
  for (const shell of SHELLS) {
    cmd.addCommand(shell, (sub) => {
      return sub
        .setHideFromHelp()
        .setSummary(`Print what the line in the profile of ${COMPLETION_SETUPS[shell].title} loads.`)
        .setAction(
          (ctx) => {
            ctx.logger.log(plugin.script(shell))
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
        // both only as typed: a config or the environment would say for good
        // which file is written, and that it is done without asking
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

// what the scripts call. It does its work as the action of an option, which no
// middleware runs around and which also runs for a command line that is wrong
function addCandidatesCommand(cmd: AnyCommand, plugin: CompletionPlugin): void {
  cmd.addCommand('candidates', (sub) => {
    return (
      sub
        .setHideFromHelp()
        // a script that takes a third field gives it: one of before reads
        // `$text, $tooltip`, and the last of those would take that field too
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
            // the words follow the shell, and the width where one is given
            const handed = ctx.argv.slice(menuWidth === undefined ? 2 : 4)
            printCandidates(plugin, ctx.argv[1] as CompletionShell, handed, menuWidth)
          },
        })
    )
  })
}

// one a line, its fields percent-encoded, a tab between: the text, the
// description, and what a menu shows where its width is given
function printCandidates(
  plugin: CompletionPlugin,
  shell: CompletionShell,
  handed: readonly string[],
  menuWidth: number | undefined
): void {
  try {
    const candidates = plugin.candidates(COMPLETION_SETUPS[shell].wordsOf(handed))
    const listTexts = menuWidth === undefined ? [] : listTextsOf(candidates, menuWidth)
    const lines = candidates.map(({ text, description }, index) => {
      const oneLine = description.replaceAll(/\s+/g, ' ')
      const fields = [text, oneLine, ...listTexts.slice(index, index + 1)]
      return `${fields.map(encodeURIComponent).join('\t')}\n`
    })
    // not by the logger, which may add to it
    process.stdout.write(lines.join(''))
  } catch {
    // whatever fails, Tab writes nothing and completes the files
  }
}
