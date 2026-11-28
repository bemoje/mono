/**
 * The queue on its own: the owner's `AsyncDependencyQueue` (from `@bemoje/queue`) as the task runner grows it, the
 * cycle check, the order, and their types. This folder imports nothing outside it, so it can be copied or used without
 * the rest of tools/tasks/ (dependency-cruiser's `tasks-queue-alone`); the rest imports it only through this file.
 */
export { AsyncDependencyQueue } from './AsyncDependencyQueue'
export { findCycle, hasCircularDependencies } from './cycles'
export { topologicalOrder } from './topologicalOrder'
export type {
  Decision,
  EndedState,
  StoredTaskDefinition,
  AsyncDependencyQueueOptions,
  TaskReport,
  QueueReport,
  RunControl,
  StopMode,
  TaskDefinition,
  TaskDefinitions,
  TaskState,
} from './queueTypes'
