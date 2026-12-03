import type { AsyncDependencyQueueOptions } from './AsyncDependencyQueueOptions'

/**
 * The name that {@link AsyncDependencyQueueOptions} had in version 1.
 *
 * @deprecated Use {@link AsyncDependencyQueueOptions}.
 */
export type IAsyncDependencyQueueOptions<TaskNames extends string> = AsyncDependencyQueueOptions<TaskNames>
