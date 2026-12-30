import type { AsyncDependencyQueueOptions } from './AsyncDependencyQueueOptions'

/**
 * The name that the options of the queue had in version 1.
 *
 * @deprecated Use the type it stands for.
 */
export type IAsyncDependencyQueueOptions<TaskNames extends string> = AsyncDependencyQueueOptions<TaskNames>
