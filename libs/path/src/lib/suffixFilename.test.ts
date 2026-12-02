import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { suffixFilename } from './suffixFilename'

describe(suffixFilename.name, function () {
  it('should append string to the end of the filename', function () {
    expect(suffixFilename('path/to/file-name.ext', '-old')).toBe('path/to/file-name-old.ext')
  })

  it('should keep the rest of the path as it is', () => {
    expect(suffixFilename('./a/file.ext', '-old')).toBe('./a/file-old.ext')
    expect(suffixFilename('c:/a/f.txt', '-old')).toBe('c:/a/f-old.txt')
    expect(suffixFilename('C:/f.txt', '-old')).toBe('C:/f-old.txt')
    expect(suffixFilename('//server/share/f.txt', '-old')).toBe('//server/share/f-old.txt')
    expect(suffixFilename('a//b/f.txt', '-old')).toBe('a/b/f-old.txt')
    expect(suffixFilename('f', '-old')).toBe('f-old')
  })
})
