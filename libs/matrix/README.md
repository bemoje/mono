# @bemoje/matrix

A matrix is a plain `number[][]`: rows of the same length, at least one row and one column. Every function that takes a matrix takes it first and never changes it: one that sets or calculates returns a new matrix.

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**matAddBy**](./src/matAddBy.ts): A copy with `n` added to every value.
- [**matAddColBy**](./src/matAddColBy.ts): A copy with `n` added to every value of the column.
- [**matAddRowBy**](./src/matAddRowBy.ts): A copy with `n` added to every value of the row.
- [**matAppendCol**](./src/matAppendCol.ts): A copy with a column added at the right.
- [**matAppendRow**](./src/matAppendRow.ts): A copy with a row added at the bottom.
- [**matClone**](./src/matClone.ts): A copy that shares no array with the matrix.
- [**matCreate**](./src/matCreate.ts): A new matrix of zeros.
- [**matDeepEquals**](./src/matDeepEquals.ts): Whether both have the same dimensions and the same values, by `===`: `NaN` is not equal to `NaN`.
- [**matDivideBy**](./src/matDivideBy.ts): A copy with every value divided by `n`.
- [**matDivideColBy**](./src/matDivideColBy.ts): A copy with every value of the column divided by `n`.
- [**matDivideRowBy**](./src/matDivideRowBy.ts): A copy with every value of the row divided by `n`.
- [**matDotProduct**](./src/matDotProduct.ts): The matrix product `matrix · other`.
- [**matEvery**](./src/matEvery.ts): Whether the predicate holds for every value.
- [**matForEach**](./src/matForEach.ts): Calls the callback for each value, row by row, until it returns `false`.
- [**matForEachInCol**](./src/matForEachInCol.ts): Calls the callback for each value of the column, until it returns `false`.
- [**matForEachInDiagonal**](./src/matForEachInDiagonal.ts): Calls the callback for each value of the diagonal from the top left, until it returns `false`.
- [**matForEachInRow**](./src/matForEachInRow.ts): Calls the callback for each value of the row, until it returns `false`.
- [**matFromIterable**](./src/matFromIterable.ts): A new matrix of the given rows, each read once.
- [**matHas**](./src/matHas.ts): Whether the matrix has a value at the position.
- [**matHasDimensions**](./src/matHasDimensions.ts): Whether the matrix has exactly this many rows and columns.
- [**matIdentity**](./src/matIdentity.ts): A new square matrix with ones on the diagonal and zeros elsewhere.
- [**matIsScalarMatrix**](./src/matIsScalarMatrix.ts): Whether the matrix is square, with one value all along its diagonal and zeros elsewhere.
- [**matIsSquareMatrix**](./src/matIsSquareMatrix.ts): Whether there are as many rows as columns.
- [**matIsZeroMatrix**](./src/matIsZeroMatrix.ts): Whether every value is zero.
- [**matMap**](./src/matMap.ts): A new matrix of what the callback returns for each value.
- [**matMapCol**](./src/matMapCol.ts): A copy with the values of the column replaced by what the callback returns.
- [**matMapRow**](./src/matMapRow.ts): A copy with the values of the row replaced by what the callback returns.
- [**matMultiplyBy**](./src/matMultiplyBy.ts): A copy with every value multiplied by `n`.
- [**matMultiplyColBy**](./src/matMultiplyColBy.ts): A copy with every value of the column multiplied by `n`.
- [**matMultiplyRowBy**](./src/matMultiplyRowBy.ts): A copy with every value of the row multiplied by `n`.
- [**matSet**](./src/matSet.ts): A copy with the value at the position.
- [**matSome**](./src/matSome.ts): Whether the predicate holds for any value.
- [**matSubtractBy**](./src/matSubtractBy.ts): A copy with `n` subtracted from every value.
- [**matSubtractColBy**](./src/matSubtractColBy.ts): A copy with `n` subtracted from every value of the column.
- [**matSubtractRowBy**](./src/matSubtractRowBy.ts): A copy with `n` subtracted from every value of the row.
- [**matSwapCols**](./src/matSwapCols.ts): A copy with the two columns swapped.
- [**matSwapRows**](./src/matSwapRows.ts): A copy with the two rows swapped.
- [**matValues**](./src/matValues.ts): The values, row by row.

Types:

- [**Matrix**](./src/types/Matrix.ts): Rows of the same length, at least one row and one column. It is checked only where one is made from an iterable. Elsewhere it is taken as given: an array from outside may be ragged or empty.
- [**ReadonlyMatrix**](./src/types/ReadonlyMatrix.ts): A matrix that is only read: what the functions take, so also a frozen one or one made `as const`.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/matrix
```

## Usage

```ts
import { matDotProduct, matFromIterable, matIdentity, matSet } from '@bemoje/matrix'

const matrix = matFromIterable([
  [1, 2],
  [3, 4],
])

matSet(matrix, 0, 0, 9)
// => [[9, 2], [3, 4]], and `matrix` is as before

matDotProduct(matrix, matIdentity(2))
// => [[1, 2], [3, 4]]
```

The dimensions and values are read from the array itself: `matrix.length`, `matrix[0].length`, `matrix[row][col]`. A row or column that is not there throws a `RangeError`; `matHas` says whether it is.
