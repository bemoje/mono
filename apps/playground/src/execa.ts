import { AsyncDependencyQueue } from '@bemoje/queue'
import { runProgram } from '@bemoje/node/runProgram'

/** Runs a yarn script with its output in the terminal, in color, and fails when it fails. */
const yarn = async (script: string) => {
  await runProgram('yarn', [script], { stdio: 'inherit', env: { FORCE_COLOR: 'true' }, throwOnFailure: true })
}

const queue = new AsyncDependencyQueue({
  concurrency: 3,
  taskDefinitions: {
    'install': { dependencies: [], run: async () => {} },
    'fix': {
      dependencies: ['install'],
      run: async () => {
        await yarn('fix')
      },
    },
    'lint:fix': {
      dependencies: ['install', 'fix'],
      run: async () => {
        await yarn('lint:fix')
      },
    },
    'format:fix:all': {
      dependencies: ['install', 'fix', 'lint:fix'],
      run: async () => {
        await yarn('format:fix:all')
      },
    },
    'typecheck': {
      dependencies: ['install', 'fix', 'lint:fix', 'format:fix:all'],
      run: async () => {
        await yarn('typecheck')
      },
    },
    'check': {
      dependencies: ['install', 'fix', 'lint:fix', 'format:fix:all'],
      run: async () => {
        await yarn('check')
      },
    },
    'build': {
      dependencies: ['install', 'fix', 'lint:fix', 'format:fix:all', 'typecheck'],
      run: async () => {
        await yarn('build')
      },
    },
    'test-coverage': {
      dependencies: ['install', 'fix', 'lint:fix', 'format:fix:all'],
      run: async () => {
        await yarn('test-coverage')
      },
    },
    'test-coverage-full': {
      dependencies: ['install', 'test-coverage'],
      run: async () => {
        await yarn('test-coverage-full')
      },
    },
    'readme': {
      dependencies: ['install', 'format:fix:all', 'test-coverage'],
      run: async () => {
        await yarn('readme')
      },
    },
  },
})

await queue.run()
