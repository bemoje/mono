import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ICommand } from '@bemoje/cli/ICommand'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { loadWithMistakes } from '../file/loadWithMistakes'

/** The default that the config file sets of an option of the command, as it is written, whatever mistakes there are. */
export function writtenDefaultOf(cmd: ICommand, name: string, file: ConfigFile<object>): unknown {
  return ['defaults', defaultsKeyOf(cmd), name].reduce<unknown>((value, key) => {
    return isPlainObject(value) ? value[key] : undefined
  }, loadWithMistakes(file).content)
}
