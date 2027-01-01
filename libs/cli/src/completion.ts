import type { Command } from './Command'
import type { CompletionPlugin } from './types/CompletionPlugin'
import type { CompletionShell } from './types/CompletionShell'
import type { Options } from './types/Options'
import type { Plugins } from './types/Plugins'
import type { SubCommands } from './types/SubCommands'
import { COMPLETION_SETUPS } from './internal/completion/COMPLETION_SETUPS'
import { findCompletionCandidates } from './internal/completion/findCompletionCandidates'

// the name that the plugin takes is free
type PluginsBefore = Plugins & { completion?: never }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCommand = Command<any, any, any, any>

/**
 * The plugin of the root of a CLI whose commands, flags and choices Tab completes in PowerShell and bash, from the
 * commands as they are at that moment. It adds the command that prints the script of a shell. The script
 * completes the app by its name and its aliases.
 */
export function completion(): <O extends Options, S extends SubCommands, P extends PluginsBefore>(
  cli: Command<[], O, S, P>
) => Command<[], O, S, P & { completion: CompletionPlugin }> {
  return <O extends Options, S extends SubCommands, P extends PluginsBefore>(cli: Command<[], O, S, P>) => {
    const plugin: CompletionPlugin = {
      candidates: (words) => {
        return findCompletionCandidates(cli, words)
      },
      script: (shell) => {
        return COMPLETION_SETUPS[shell].script([cli.name, ...cli.aliases])
      },
    }
    return cli
      .beforeRead(() => {
        addCompletionCommand(cli, plugin)
      })
      .addPlugin('completion', plugin)
  }
}

function addCompletionCommand(cli: AnyCommand, plugin: CompletionPlugin): void {
  cli.addCommand('completion', (cmd) => {
    cmd.setSummary(`Have Tab complete ${cli.name} in PowerShell or bash.`)
    addScriptCommand(cmd, cli.name, 'powershell', plugin)
    addScriptCommand(cmd, cli.name, 'bash', plugin)
    addCandidatesCommand(cmd, plugin)
    return cmd
  })
}

function addScriptCommand(cmd: AnyCommand, name: string, shell: CompletionShell, plugin: CompletionPlugin): void {
  const { title, profile, profileLine } = COMPLETION_SETUPS[shell]
  cmd.addCommand(shell, (sub) => {
    return (
      sub
        .setSummary(`Print the script that completes ${name} in ${title}.`)
        .setDescription(`Add this line to ${profile}:`, '', profileLine(name))
        // a line that is wrapped cannot be copied
        .setHelpSettings({ minWidthToWrap: Number.POSITIVE_INFINITY })
        .setAction(
          (ctx) => {
            ctx.logger.log(plugin.script(shell))
          },
          { onlyCtx: true }
        )
    )
  })
}

// what the scripts call. It does its work as the action of an option, which no
// middleware runs around and which also runs for a command line that is wrong
function addCandidatesCommand(cmd: AnyCommand, plugin: CompletionPlugin): void {
  cmd.addCommand('candidates', (sub) => {
    return sub.setHideFromHelp().addOption('--at-tab <shell>', {
      required: false,
      hideFromHelp: true,
      action: (ctx) => {
        // the shell, and the words, after the flag
        printCandidates(plugin, ctx.argv[1] as CompletionShell, ctx.argv.slice(2))
      },
    })
  })
}

// one a line, the text and the description percent-encoded, a tab between
function printCandidates(plugin: CompletionPlugin, shell: CompletionShell, handed: readonly string[]): void {
  try {
    const words = COMPLETION_SETUPS[shell].wordsOf(handed)
    const lines = plugin.candidates(words).map(({ text, description }) => {
      const oneLine = description.replaceAll(/\s+/g, ' ')
      return `${encodeURIComponent(text)}\t${encodeURIComponent(oneLine)}\n`
    })
    // not by the logger, which may add to it
    process.stdout.write(lines.join(''))
  } catch {
    // whatever fails, Tab writes nothing and completes the files
  }
}
