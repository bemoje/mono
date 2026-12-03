import type { InspectOptions } from 'util'
import type { Inspector } from '../Inspector'
import type { inspect } from 'util'

/**
 * Interface that target objects must implement to be inspectable.
 * Provides standard inspection methods for debugging and serialization.
 */
export interface InspectorTarget {
  [inspect.custom](depth: number, options: InspectOptions): string
  get inspector(): Inspector
  toJSON(): Partial<this>
}
