# @bemoje/number

Number formatting, rounding, and mathematical utilities.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**NumberFormatter**](./src/NumberFormatter.ts): A utility class for formatting and parsing numbers with locale-specific separators. This class allows for customizing thousand and decimal separators, setting precision for decimal places, and supports different locales for international number formatting.
- [**bytesToKilobytes**](./src/bytesToKilobytes.ts): Converts a given number of bytes into kilobytes.
- [**bytesToMegabytes**](./src/bytesToMegabytes.ts): Converts a given number of bytes into megabytes.
- [**countDecimals**](./src/countDecimals.ts): The number of decimals of the shortest text that gives the number: 1.5e-7 has 8.
- [**round**](./src/round.ts): Round a number to a specified number of decimal places, none by default.
- [**roundDown**](./src/roundDown.ts): Round a given number down with a given precision. Shifts with exponential notation to avoid floating-point issues.
- [**roundToNearest**](./src/roundToNearest.ts): The multiple of `nearest` that is closest to the number, a half rounding up. A fraction can leave a floating-point error, and `NaN` or a `nearest` of 0 gives `NaN`.
- [**roundUp**](./src/roundUp.ts): Round a given number up with a given precision. Shifts with exponential notation to avoid floating-point issues.
- [**roundWith**](./src/roundWith.ts): Round a given number with a given precision and rounding function. Shifts with exponential notation to avoid floating-point issues. A finite number gives a finite number: one that the shift or the result would make too large for a number comes back as it is.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/number
```

## Usage

### Rounding

Precision-safe rounding to avoid floating-point issues:

```ts
import { countDecimals, round, roundUp, roundDown, roundToNearest, roundWith } from '@bemoje/number'

round(1.2345, 2) // 1.23
roundUp(1.2345, 2) // 1.24
roundDown(5.6789, 2) // 5.67
roundToNearest(111, 10) // 110

// Custom rounding function
roundWith(1.5, 0, Math.ceil) // 2

countDecimals(1.5e-7) // 8
```

### Number Formatting

Locale-aware number formatting and parsing:

```ts
import { NumberFormatter } from '@bemoje/number'

const fmt = new NumberFormatter(2)
fmt.format(1234567.89) // '1,234,567.89'
fmt.parse('1,234.56') // 1234.56

// Danish locale
fmt.locale('da-DK')
fmt.format(1234567.89) // '1.234.567,89'

// Define custom locales
NumberFormatter.defineLocale('fr-FR', ' ', ',')
```

### Byte Conversion

```ts
import { bytesToKilobytes, bytesToMegabytes } from '@bemoje/number'

bytesToKilobytes(1024) // 1
bytesToMegabytes(1048576) // 1
```
