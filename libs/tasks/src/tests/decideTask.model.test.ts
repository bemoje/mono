import type { Granularity } from '../types/Granularity'
import type { TaskRecordEntry } from '../types/TaskRecordEntry'
import { decideTask } from '../decideTask'
import { defineTask } from '../defineTask'
import { describe } from 'vitest'
import { entryAfterPass } from '../entryAfterPass'
import { expect } from 'vitest'
import { isSelected } from '../isSelected'
import { it } from 'vitest'
import upath from 'upath'

/** A file of the model: its text and the files it imports, which may be gone. */
type ModelFile = { text: string; imports: string[] }

const ROOT = upath.resolve('/model')
const FILES = ['d0/a.ts', 'd0/b.ts', 'd0/c.ts', 'd1/a.ts', 'd1/b.ts', 'lib/x.ts', 'lib/y.ts', 'lib/z.ts']
const SELECTIONS = [[], [], ['d0/**'], ['d1/**'], ['d0/a.ts'], ['d0/**', 'lib/**'], ['lib/**']]
const isInput = (file: string) => {
  return file.startsWith('d')
}
const CONFIG = 'cfg.ts'

/**
 * Runs a task against a model of files for a number of steps. Each step changes some files (their text, what they
 * import), adds and removes some, may change the config, and then runs the task, with or without a selection, forced or
 * not, failing or not, deciding with `decideTask` and recording with `entryAfterPass`. After each step that did not
 * fail, every input file the task has to answer for (within the selection, or all of them for a 'whole' task) must
 * have been handled by a passed run in exactly the state it is in now: its text, the config, and for a 'related' task
 * every file it reaches through imports. Gives what went wrong, or undefined.
 */
function runModel(granularity: Granularity, seed: number, steps: number): string | undefined {
  let state = seed
  const random = () => {
    return (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32
  }
  const pick = <T>(items: readonly T[]): T => {
    return items[Math.floor(random() * items.length)]
  }
  // Some runs keep an import of a file that is gone in the graph, some leave it out
  const keepsImportsOfGoneFiles = random() < 0.5

  const files = new Map<string, ModelFile>()
  const importsOf = (file: string) => {
    return [
      ...new Set(
        Array.from({ length: Math.floor(random() * 3) }, () => {
          return pick(FILES)
        }).filter((one) => {
          return one !== file
        })
      ),
    ]
  }
  for (const file of FILES.filter(() => {
    return random() < 0.8
  })) {
    files.set(file, { text: '1', imports: [] })
  }
  for (const [file, model] of files) {
    model.imports = importsOf(file)
  }
  // The config file is code: it imports files of the model too, inputs among them, and decides with all it reaches
  let config = 'c1'
  let configImports = importsOf(CONFIG)
  const hashOf = (file: string) => {
    return file === CONFIG
      ? `${config}|${configImports.join(',')}`
      : `${files.get(file)!.text}|${files.get(file)!.imports.join(',')}`
  }
  const isThere = (file: string) => {
    return file === CONFIG || files.has(file)
  }
  const graph = () => {
    return new Map(
      [...files, [CONFIG, { text: config, imports: configImports }] as const].map(([file, { imports }]) => {
        return [
          file,
          keepsImportsOfGoneFiles
            ? imports
            : imports.filter((one) => {
                return files.has(one)
              }),
        ]
      })
    )
  }
  const closureOf = (file: string, of: Map<string, string[]>) => {
    const seen = new Set<string>()
    const todo = [file]
    for (let next = todo.pop(); next !== undefined; next = todo.pop()) {
      if (!seen.has(next)) {
        seen.add(next)
        todo.push(...(of.get(next) ?? []))
      }
    }
    return seen
  }
  /** What a passed run must have seen of an input file for it to be skipped now. */
  const stateOf = (input: string, inputs: readonly string[]) => {
    const states = (of: Iterable<string>) => {
      return [...of].sort().map((file) => {
        return `${file}=${isThere(file) ? hashOf(file) : '-'}`
      })
    }
    const configState = states(closureOf(CONFIG, graph())).join(';')
    if (granularity === 'file') {
      return `${configState}#${hashOf(input)}`
    }
    if (granularity === 'related') {
      return `${configState}#${states(closureOf(input, graph())).join(';')}`
    }
    return `${configState}#${states(inputs).join(';')}`
  }

  const task = defineTask({ name: 't', inputFiles: ['d*/*.ts'], configFiles: [CONFIG], granularity, run() {} })
  let entry: TaskRecordEntry | undefined
  const handled = new Map<string, Set<string>>()
  const log: string[] = []
  for (let step = 0; step < steps; step++) {
    for (let change = Math.floor(random() * 3); change > 0; change--) {
      const roll = random()
      const file = pick(FILES)
      if (roll < 0.35 && files.has(file)) {
        files.get(file)!.text = String(Math.floor(random() * 3))
        log.push(`edit ${file}`)
      } else if (roll < 0.5 && files.has(file)) {
        files.get(file)!.imports = importsOf(file)
        log.push(`imports of ${file}`)
      } else if (roll < 0.6 && files.has(file)) {
        files.delete(file)
        log.push(`remove ${file}`)
      } else if (roll < 0.75 && !files.has(file)) {
        files.set(file, { text: String(Math.floor(random() * 3)), imports: importsOf(file) })
        log.push(`add ${file}`)
      } else if (roll < 0.8) {
        config = `c${Math.floor(random() * 3)}`
        log.push(`config ${config}`)
      } else if (roll < 0.85) {
        configImports = importsOf(CONFIG)
        log.push(`imports of ${CONFIG}`)
      }
    }
    const selection = pick(SELECTIONS)
    const isForced = random() < 0.08
    const fails = random() < 0.15
    const importGraph = graph()
    const inputs = [...files.keys()].filter(isInput).sort()
    // What the inputs reach, for a related task, and what the config file reaches, for any task
    const reached = new Set([
      ...(granularity === 'related'
        ? inputs.flatMap((input) => {
            return [...closureOf(input, importGraph)]
          })
        : []),
      ...closureOf(CONFIG, importGraph),
    ])
    const imported = [...reached].filter((file) => {
      return !isInput(file) && file !== CONFIG && files.has(file)
    })
    const hashes = (of: readonly string[]) => {
      return Object.fromEntries(
        of.map((file) => {
          return [file, hashOf(file)]
        })
      )
    }
    const filesNow = {
      inputFileHashes: hashes(inputs),
      configFileHashes: { [CONFIG]: hashOf(CONFIG) },
      outputFileHashes: {},
      importedFileHashes: hashes(imported),
    }
    const decision = decideTask({ task, entry, files: filesNow, selection, root: ROOT, isForced, importGraph })
    const states = new Map(
      inputs.map((input) => {
        return [input, stateOf(input, inputs)]
      })
    )
    log.push(`step ${step} ${JSON.stringify(selection)} forced=${isForced} fails=${fails}: ${decision.kind}`)
    if (decision.kind === 'run' && fails) {
      continue
    }
    if (decision.kind === 'run') {
      for (const file of decision.files) {
        handled.set(file, new Set([...(handled.get(file) ?? []), states.get(file)!]))
      }
    }
    const passedAtMs = step
    entry = entryAfterPass({
      task,
      decision,
      previousEntry: entry,
      filesAtTurn: filesNow,
      outputFileHashesAfterRun: {},
      passedAtMs,
      importGraph,
    })
    for (const input of inputs) {
      const isAnswered = granularity === 'whole' || isSelected(input, selection, ROOT)
      if (isAnswered && !handled.get(input)?.has(states.get(input)!)) {
        return `seed ${seed}, step ${step}: ${input} is up to date, but no passed run saw ${states.get(input)}\n${log.slice(-12).join('\n')}`
      }
    }
  }
  return undefined
}

describe('decideTask with entryAfterPass, against a model of files that change', () => {
  it.each<Granularity>(['file', 'related', 'whole'])(
    '%s: a task is only up to date in a state of its files and config, with all the config imports, that a passed run handled',
    { timeout: 60_000 },
    (granularity) => {
      for (let seed = 1; seed <= 1000; seed++) {
        expect(runModel(granularity, seed, 12)).toBeUndefined()
      }
    }
  )
})
