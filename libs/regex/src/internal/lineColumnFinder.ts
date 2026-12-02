/**
 * Gives a function that tells the line (from 1) and the column (from 0) of an index in the content. A line break is
 * the last column of the line it ends, and an index past the end counts on in the last line.
 *
 * It is made for many lookups in one content, which is what makes each of them cheap:
 * - The content is read for line breaks only once, and only as far as the highest index asked for so far: a caller
 *   that stops at the first match of a long content has read only up to that match.
 * - Each lookup starts at the line of the one before it. The matches of a regex come in rising order, and the groups
 *   of a match lie inside it, so the line is most often the same one or one just after it, and is found in a step or
 *   two. An index anywhere else is still found, in steps of half.
 */
export default function lineColumnFinder(
  getString: () => string
): (index: number) => { line: number; column: number } {
  // Where each line starts, as far as the content has been read
  const lineStarts = [0]
  let readToTheEnd = false
  // The line of the lookup before this one, counted from 0
  let line = 0

  return (index) => {
    // Read on, until a line starts after the index
    while (!readToTheEnd && lineStarts[lineStarts.length - 1] <= index) {
      const lineBreak = getString().indexOf('\n', lineStarts[lineStarts.length - 1])
      if (lineBreak === -1) {
        readToTheEnd = true
      } else {
        lineStarts.push(lineBreak + 1)
      }
    }

    // The last line that starts at or before the index is between low and high
    let low = 0
    let high = lineStarts.length - 1
    if (lineStarts[line] <= index) {
      // At or after the line of the lookup before: step on from it, twice as far each time, until a line starts
      // after the index
      low = line
      let step = 1
      while (low + step <= high && lineStarts[low + step] <= index) {
        low += step
        step *= 2
      }
      high = Math.min(high, low + step - 1)
    } else {
      high = Math.max(line - 1, 0)
    }
    while (low < high) {
      const middle = (low + high + 1) >> 1
      if (lineStarts[middle] <= index) {
        low = middle
      } else {
        high = middle - 1
      }
    }

    line = low
    return { line: low + 1, column: index - lineStarts[low] }
  }
}
