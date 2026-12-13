# @bemoje/node

Node.js utilities for logging, timing, streams, terminal output, and system monitoring.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**StringStream**](./src/StringStream.ts): Extension of Node's native Readable class for converting a string into a Readable stream.
- [**argvHasHelpFlag**](./src/argvHasHelpFlag.ts): Checks if the command line arguments contain a help flag (--help or -h).
- [**createLogger**](./src/createLogger.ts): Creates a logger instance with colored output and consistent formatting.
- [**formatTableForTerminal**](./src/formatTableForTerminal.ts): Formats a 2D array of strings as a terminal table with optional headers and styling.
- [**getCurrentMemoryUsage**](./src/getCurrentMemoryUsage.ts): Get the current heap memory usage in megabytes.
- [**initColorSettings**](./src/initColorSettings.ts): Initializes color settings for the terminal and Node.js inspect utility based on terminal support.
- [**isTerminalColorSupported**](./src/isTerminalColorSupported.ts): Check if colored terminal output is (probably) supported.
- [**memoryUsage**](./src/memoryUsage.ts): Returns the memory usage of the Node.js process with values converted from bytes to megabytes and rounded to the specified precision.
- [**promptInput**](./src/promptInput.ts): Prompt the user for input.
- [**streamToString**](./src/streamToString.ts): Drain a Readable into a string.
- [**timer**](./src/timer.ts): Executes a task and logs the execution time.
- [**toError**](./src/toError.ts): Converts the given value to an Error object. If the value is already an Error object, it is returned as is. If the value is not an Error object, it is converted to a string and used as the error message.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/node
```

## Usage

### Create Logger

Colored, prefixed terminal logging:

```ts
import { createLogger } from '@bemoje/node'

const log = createLogger('MyApp')

log.start('Initializing...') // [MyApp] [START] Initializing...
log.info('Processing data') // [MyApp] [INFO]  Processing data
log.done('Complete!') // [MyApp] [DONE]  Complete!
log.warn('Disk space low') // [MyApp] [WARN]  Disk space low
log.error(new Error('fail')) // [MyApp] [ERROR] Error: fail
log.debug('Debug info') // [MyApp] [DEBUG] Debug info
```

### Timer

Measure and log task execution time:

```ts
import { timer } from '@bemoje/node'

// Sync
timer('build', (log) => {
  // ... do work
  log.info('Step 1 done')
})
// [build] [START]
// [build] [INFO]  Step 1 done
// [build] [DONE]  1.23 seconds

// Async
await timer('deploy', async (log) => {
  await deployToServer()
})
```

### Streams

```ts
import { streamToString, StringStream } from '@bemoje/node'

// Convert a Readable stream to string
const content = await streamToString(fs.createReadStream('file.txt'))

// Create a Readable from a string
const stream = new StringStream('hello world')
```

### Prompt User Input

```ts
import { prompt } from '@bemoje/node'

const name = await prompt('What is your name? ')

// With validation callback
const age = await prompt('Age: ', (input) => {
  const n = parseInt(input)
  return isNaN(n) ? '' : input // return empty to re-prompt
})
```

### Memory Usage

```ts
import { memoryUsage, getCurrentMemoryUsage } from '@bemoje/node'

const mem = memoryUsage(2) // rounded to 2 decimals
console.log(mem.heapUsed) // e.g. 45.23 (MB)

const heapMB = getCurrentMemoryUsage() // current heap in MB
```
