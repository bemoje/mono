import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { prefixFilename } from '../src/prefixFilename'

describe(prefixFilename.name, function () {
  it('should append string at the beginning of the filename', function () {
    expect(prefixFilename('path/to/file-name.ext', 'new-')).toBe('path/to/new-file-name.ext')
    expect(prefixFilename('file-name.ext', 'new-')).toBe('new-file-name.ext')
  })
})
