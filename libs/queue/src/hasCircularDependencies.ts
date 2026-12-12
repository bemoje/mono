import { findCycle } from './findCycle'

/**
 * Depth-first search (DFS) algorithm to detect circular dependencies in our task definition graph.
 *
 * @remarks
 * It counts what a task depends on and what it is ordered after. `findCycle` also names the cycle.
 */
export function hasCircularDependencies<TaskNames extends string>(taskDefinitions: {
  [K in TaskNames]: { dependencies: readonly TaskNames[]; runsAfterEndOf?: readonly TaskNames[] }
}): boolean {
  const names: TaskNames[] = []
  for (const name in taskDefinitions) {
    names.push(name)
  }
  const edgesOf = (name: TaskNames) => {return [
    ...taskDefinitions[name].dependencies,
    ...(taskDefinitions[name].runsAfterEndOf ?? []),
  ]}
  return findCycle(names, edgesOf) !== undefined
}
