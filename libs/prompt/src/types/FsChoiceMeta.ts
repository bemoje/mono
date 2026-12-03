import type { FsMeta } from './FsMeta'
import type { IChoice } from './IChoice'

/**
 * A choice that is a file system entry, with the meta data attached by the suggest functions.
 */
export type FsChoiceMeta = IChoice<string> & { meta: FsMeta }
