import type { IChoice } from './IChoice'
import type { Meta } from './Meta'

/**
 * A choice with the meta data attached by the suggest functions.
 */
export type ChoiceMeta = IChoice<string> & { meta: Meta }
