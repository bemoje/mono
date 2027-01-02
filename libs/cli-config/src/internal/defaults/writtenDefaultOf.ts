import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ICommand } from '@bemoje/cli/ICommand'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { loadWithMistakes } from '../file/loadWithMistakes'

/**
 * Reads the default that the config file has for an option in the section of the command itself. The value is as it is
 * written, also when the config has mistakes.
 */
export function writtenDefaultOf(cmd: ICommand, name: string, file: ConfigFile<object>): unknown {
  return ['defaults', defaultsKeyOf(cmd), name].reduce<unknown>((value, key) => {
    return isPlainObject(value) ? value[key] : undefined
  }, loadWithMistakes(file).content)
}
