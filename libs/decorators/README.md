# @bemoje/decorators

TypeScript decorators for lazy property initialization and method memoization.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**lazyProp**](./src/lazyProp.ts): Decorator to memoize a method or getter accessor property, for each instance.
- [**memoizeAsync**](./src/memoizeAsync.ts): Decorator to memoize an async method. Uses memoizee library, so if params are objects, the decorator needs a normalizer function.
- [**memoizeSync**](./src/memoizeSync.ts): Decorator to memoize a sync method.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/decorators
```

## Usage

### Lazy Properties

Defer expensive computation until first access, then cache the result:

```ts
import { lazyProp } from '@bemoje/decorators'

class Config {
  @lazyProp
  get expensiveValue() {
    console.log('Computing...')
    return Array.from({ length: 1000 }, (_, i) => i * i)
  }
}

const config = new Config()
config.expensiveValue // logs 'Computing...', returns array
config.expensiveValue // returns cached array (no recomputation)
```

### Lazy Properties with Expiry

Cache a value until it is of an age, from 1 ms to 24.8 days. Any other age throws. It works for a getter and a method:

```ts
import { lazyProp } from '@bemoje/decorators'

class DataService {
  @lazyProp('5 min') // re-fetches after 5 minutes
  get cachedData() {
    return fetchFromDatabase()
  }

  @lazyProp(30000) // re-fetches after 30 seconds
  get frequentlyUpdated() {
    return getLatestMetrics()
  }

  @lazyProp('1 h') // one value for each set of arguments
  report(year: number) {
    return buildReport(year)
  }
}
```

### Sync Memoization

Cache method results based on arguments:

```ts
import { memoizeSync } from '@bemoje/decorators'

class MathService {
  @memoizeSync()
  fibonacci(n: number): number {
    if (n <= 1) return n
    return this.fibonacci(n - 1) + this.fibonacci(n - 2)
  }
}

const svc = new MathService()
svc.fibonacci(40) // computed once, cached for subsequent calls
```

### Async Memoization

Cache the results of an async method, here for 10 minutes each. `memoizeSync` and `memoizeAsync` take the same ages as `lazyProp`; with none, a result is kept:

```ts
import { memoizeAsync } from '@bemoje/decorators'

class ApiClient {
  @memoizeAsync('10 min')
  async fetchUser(id: string) {
    const res = await fetch(`/api/users/${id}`)
    return res.json()
  }
}

const client = new ApiClient()
await client.fetchUser('123') // fetches from API
await client.fetchUser('123') // returns cached result
```
