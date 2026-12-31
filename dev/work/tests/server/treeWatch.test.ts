import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { onTestFinished } from 'vitest'
import path from 'node:path'
import { treeWatcher } from '../../src/server/treeWatch'
import { useTempRepo } from '../helpers/tempRepo'
import { vi } from 'vitest'
import { writeFileIn } from '../helpers/tempRepo'

// Node watches a whole directory itself on these only; elsewhere nothing is told
const IS_TREE_WATCHABLE = process.platform === 'win32' || process.platform === 'darwin'
// Generous: what is waited for is the notice itself, however busy the machine
const NOTICE_WITHIN_MS = 20_000

const repo = useTempRepo()

/** A watcher, closed with the test, with what it told and what the system told it: `<directory>:<name>`. */
function watching() {
  const heard: string[] = []
  const watch = fs.watch
  const spy = vi.spyOn(fs, 'watch').mockImplementation(((
    directory: string,
    options: fs.WatchOptionsWithStringEncoding,
    hear: fs.WatchListener<string>
  ) => {
    return watch(directory, options, (event, name) => {
      hear(event, name)
      heard.push(`${path.basename(directory)}:${String(name).replaceAll('\\', '/')}`)
    })
  }) as typeof fs.watch)
  const onChange = vi.fn()
  const trees = treeWatcher(onChange)
  onTestFinished(() => {
    trees.close()
    spy.mockRestore()
  })
  const waitFor = (isThere: () => boolean) => {
    return vi.waitFor(
      () => {
        if (!isThere()) {
          throw new Error(`not heard yet: ${heard.join(', ')}`)
        }
      },
      { timeout: NOTICE_WITHIN_MS, interval: 5 }
    )
  }
  return { trees, heard, onChange, waitFor }
}

describe(treeWatcher.name, () => {
  it.runIf(IS_TREE_WATCHABLE)(
    'should give another stamp after a change under the directory, also one removed and made again, not under node_modules (where the system watches a tree)',
    { timeout: 3 * NOTICE_WITHIN_MS },
    async () => {
      const directory = path.join(repo.path, 'tree')
      fs.mkdirSync(path.join(directory, 'node_modules'), { recursive: true })
      const { trees, heard, onChange, waitFor } = watching()
      const atFirst = await trees.stampOf(directory)

      writeFileIn(directory, 'node_modules/made.js', 'x')
      await waitFor(() => {
        return heard.includes('tree:node_modules/made.js')
      })
      expect(onChange).not.toHaveBeenCalled()
      await expect(trees.stampOf(directory)).resolves.toBe(atFirst)

      writeFileIn(directory, 'src/a.ts', 'a')
      await waitFor(() => {
        return onChange.mock.calls.length > 0
      })
      const changed = await trees.stampOf(directory)
      expect(changed).not.toBe(atFirst)

      fs.rmSync(directory, { recursive: true })
      fs.mkdirSync(directory)
      const again = await trees.stampOf(directory)
      expect(again).toBeDefined()
      expect([atFirst, changed]).not.toContain(again)
    }
  )

  it.runIf(IS_TREE_WATCHABLE)(
    'should tell of a directory that is removed, and then fall silent (where the system watches a tree)',
    { timeout: 3 * NOTICE_WITHIN_MS },
    async () => {
      const [removed, other] = ['removed', 'other'].map((name) => {
        const directory = path.join(repo.path, name)
        fs.mkdirSync(directory)
        return directory
      })
      // Both are there: they were just made
      const { trees, heard, onChange, waitFor } = watching()
      await trees.stampOf(removed!)

      fs.rmSync(removed!, { recursive: true })
      await waitFor(() => {
        return onChange.mock.calls.length > 0
      })
      await expect(trees.stampOf(removed!)).resolves.toBeUndefined()
      const ofRemoved = () => {
        return heard.filter((one) => {
          return one.startsWith('removed:')
        }).length
      }
      const told = ofRemoved()

      // Another notice from the system: by when it is here, those of a directory not let go would be too
      await trees.stampOf(other!)
      writeFileIn(other!, 'a.ts', 'a')
      await waitFor(() => {
        return heard.includes('other:a.ts')
      })
      expect(ofRemoved()).toBe(told)
    }
  )
})
