import type { ICommand } from '@bemoje/cli/ICommand'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { withDefaultsOf } from '@bemoje/cli-config/withDefaultsOf'

/**
 * Makes a config of the shape before into that of now: each setting becomes a default of the option of `open-repo open`
 * that took its place. What is the default of open-repo already is not kept, and a default that the config has wins.
 */
export function upgradeConfig(content: unknown, { cli }: { cli: ICommand }): unknown {
  if (!isPlainObject(content)) {
    return content
  }
  const { repoGlobs, ideLaunchCommand, ...kept } = content as Record<string, unknown>
  return repoGlobs === undefined && ideLaunchCommand === undefined
    ? content
    : withDefaultsOf(kept, cli.commands.open, { repoGlobs, ideLaunchCommand })
}
