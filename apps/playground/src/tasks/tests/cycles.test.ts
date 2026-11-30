import type { TaskDefinitions } from '../../../../tools/tasks/queue'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findCycle } from '../../../../tools/tasks/queue'
import { hasCircularDependencies } from '../../../../tools/tasks/queue'
import { it } from 'vitest'

describe('hasCircularDependencies', () => {
  it('should return false for no dependencies', () => {
    const taskDefinitions: TaskDefinitions<'taskA' | 'taskB'> = {
      taskA: { dependencies: [], run: async () => {} },
      taskB: { dependencies: [], run: async () => {} },
    }

    expect(hasCircularDependencies(taskDefinitions)).toBe(false)
  })

  it('should return false for linear dependencies', () => {
    const taskDefinitions: TaskDefinitions<'taskA' | 'taskB' | 'taskC'> = {
      taskA: { dependencies: ['taskB'], run: async () => {} },
      taskB: { dependencies: ['taskC'], run: async () => {} },
      taskC: { dependencies: [], run: async () => {} },
    }

    expect(hasCircularDependencies(taskDefinitions)).toBe(false)
  })

  it('should return true for direct circular dependency', () => {
    const taskDefinitions: TaskDefinitions<'taskA' | 'taskB'> = {
      taskA: { dependencies: ['taskB'], run: async () => {} },
      taskB: { dependencies: ['taskA'], run: async () => {} },
    }

    expect(hasCircularDependencies(taskDefinitions)).toBe(true)
  })

  it('should return true for indirect circular dependency', () => {
    const taskDefinitions: TaskDefinitions<'taskA' | 'taskB' | 'taskC'> = {
      taskA: { dependencies: ['taskB'], run: async () => {} },
      taskB: { dependencies: ['taskC'], run: async () => {} },
      taskC: { dependencies: ['taskA'], run: async () => {} },
    }

    expect(hasCircularDependencies(taskDefinitions)).toBe(true)
  })

  it('should return false for complex acyclic graph', () => {
    const taskDefinitions: TaskDefinitions<'taskA' | 'taskB' | 'taskC' | 'taskD'> = {
      taskA: { dependencies: ['taskB', 'taskC'], run: async () => {} },
      taskB: { dependencies: ['taskD'], run: async () => {} },
      taskC: { dependencies: ['taskD'], run: async () => {} },
      taskD: { dependencies: [], run: async () => {} },
    }

    expect(hasCircularDependencies(taskDefinitions)).toBe(false)
  })

  it('should return true for complex cyclic graph', () => {
    const taskDefinitions: TaskDefinitions<'taskA' | 'taskB' | 'taskC' | 'taskD'> = {
      taskA: { dependencies: ['taskB', 'taskC'], run: async () => {} },
      taskB: { dependencies: ['taskD'], run: async () => {} },
      taskC: { dependencies: ['taskD'], run: async () => {} },
      taskD: { dependencies: ['taskA'], run: async () => {} },
    }

    expect(hasCircularDependencies(taskDefinitions)).toBe(true)
  })

  it('counts what a task is ordered after', () => {
    const taskDefinitions: TaskDefinitions<'taskA' | 'taskB'> = {
      taskA: { dependencies: ['taskB'], run: async () => {} },
      taskB: { dependencies: [], runsAfterEndOf: ['taskA'], run: async () => {} },
    }

    expect(hasCircularDependencies(taskDefinitions)).toBe(true)
  })
})

describe('findCycle', () => {
  it('names the cycle, its first node again at the end', () => {
    const edges: Record<string, string[]> = { a: ['b'], b: ['c'], c: ['a'], d: [] }
    expect(findCycle(['d', 'a', 'b', 'c'], (node) => edges[node] ?? [])).toEqual(['a', 'b', 'c', 'a'])
  })

  it('finds none in a graph without one, and a node that depends on itself is one', () => {
    expect(findCycle(['a', 'b'], (node) => (node === 'a' ? ['b'] : []))).toBeUndefined()
    expect(findCycle(['a'], () => ['a'])).toEqual(['a', 'a'])
  })
})
