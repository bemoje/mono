# @bemoje/date

Lightweight date and time utilities for formatting, time-unit conversion, and duration measurement.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**Timer**](./src/Timer.ts): Returns a function that returns the elapsed time since invokation.
- [**dateString**](./src/dateString.ts): Returns the local date formatted as: yyyy-MM-dd. A string without a time is that day.
- [**daysToMs**](./src/daysToMs.ts): Converts days to milliseconds.
- [**getWeek**](./src/getWeek.ts): Get the week number of the year for a given date using Danish locale.
- [**hasCooldownElapsed**](./src/hasCooldownElapsed.ts): Determines if a specified cooldown period has elapsed since a given date.
- [**hoursToMs**](./src/hoursToMs.ts): Converts hours to milliseconds.
- [**minutesToMs**](./src/minutesToMs.ts): Converts minutes to milliseconds.
- [**monthNameDa**](./src/monthNameDa.ts): Returns the name, in Danish language, of the month corresponding to the provided month number.
- [**monthNameDaRelative**](./src/monthNameDaRelative.ts): Get the (Danish) name of the month relative to the current month.
- [**msSinceDate**](./src/msSinceDate.ts): Calculates the number of milliseconds that have elapsed since the given date.
- [**secondsToMs**](./src/secondsToMs.ts): Converts seconds to milliseconds.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/date
```

## Usage

### Date Formatting

```ts
import { dateString } from '@bemoje/date'

dateString()
// => '2026-02-28'

dateString(new Date(2025, 0, 15))
// => '2025-01-15'
```

### Time Unit Conversion

```ts
import { daysToMs, hoursToMs, minutesToMs, secondsToMs } from '@bemoje/date'

daysToMs(1) // => 86400000
hoursToMs(2) // => 7200000
minutesToMs(30) // => 1800000
secondsToMs(45) // => 45000
```

### Duration & Cooldowns

```ts
import { daysToMs, hasCooldownElapsed, msSinceDate, Timer } from '@bemoje/date'

// Milliseconds elapsed since a date
const start = new Date(2026, 1, 1) // 00:00 on 1 February 2026, local time
msSinceDate(start)
// => number of ms since then

// Check if a cooldown period has passed
hasCooldownElapsed(start, daysToMs(7))
// => true (if more than 7 days have passed)

// Stopwatch-style timer
const elapsed = Timer()
// ... do some work ...
elapsed()
// => '142ms' (human-readable duration string)
```

### Week Numbers

```ts
import { getWeek } from '@bemoje/date'

getWeek(new Date('2026-02-28'))
// => 9
```

### Danish Month Names

```ts
import { monthNameDa, monthNameDaRelative } from '@bemoje/date'

monthNameDa(3)
// => 'Marts'

monthNameDaRelative(1)
// => next month's name in Danish
```
