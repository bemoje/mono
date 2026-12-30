import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { suffixFilename } from '../src/suffixFilename'

describe(suffixFilename.name, function () {
  it('should append string to the end of the filename', function () {
    expect(suffixFilename('path/to/file-name.ext', '-old')).toBe('path/to/file-name-old.ext')
    expect(suffixFilename('file-name.ext', '-old')).toBe('file-name-old.ext')
  })
})
