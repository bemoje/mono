import type { AsyncValidator } from './AsyncValidator'
import type { SyncValidator } from './SyncValidator'

/**
 * Union type of any either <sync, async> either <predicate, reasoned> validator function.
 * @see SyncValidator
 * @see AsyncValidator
 */
export type Validator = SyncValidator | AsyncValidator
