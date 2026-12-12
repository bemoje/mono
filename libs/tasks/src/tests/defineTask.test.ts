import assert from 'node:assert'
import { defineTask } from '../defineTask'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(defineTask.name, () => {
  it('examples', () => {
    expect(() => {
      const install = defineTask({ name: 'install', inputFiles: ['package.json', '**/package.json'], run() {} })
      const lint = defineTask({
        name: 'eslint-check',
        dependsOn: [install],
        inputFiles: ['libs/**/*.ts', '!**/*.d.ts'],
        configFiles: ['eslint.config.mjs'],
        granularity: 'file',
        run({ files, isEverything }) {
          assert.ok(isEverything || files.length > 0)
        },
      })
      const gate = defineTask({ name: 'prepush', dependsOn: [install, lint] })

      assert.strictEqual(lint.granularity, 'file')
      assert.deepStrictEqual(gate.dependsOn, [install, lint])
      assert.strictEqual(gate.run, undefined, 'a group')
      assert.ok(Object.isFrozen(lint))
    }).not.toThrow()
  })

  describe('defaults', () => {
    it('should fill in the defaults', () => {
      const task = defineTask({ name: 'a', run() {} })
      expect(task).toEqual({
        name: 'a',
        run: task.run,
        dependsOn: [],
        teardown: [],
        after: [],
        granularity: 'whole',
        isSafeToKill: false,
        emptyBeforeRun: [],
        takesToolArgs: false,
      })
    })

    it('should keep every option given', () => {
      const other = defineTask({ name: 'other', run() {} })
      const stop = defineTask({ name: 'stop', run() {} })
      const first = defineTask({ name: 'first', run() {} })
      const lint = defineTask({ name: 'lint', run() {} })
      const globs = () => {
        return ['x']
      }
      const run = () => {}
      const task = defineTask({
        name: 'a',
        description: 'does a',
        run,
        dependsOn: [other],
        teardown: [stop],
        after: [first],
        inputFiles: ['src/**'],
        configFiles: globs,
        outputFiles: ['dist/**'],
        granularity: 'related',
        isSafeToKill: true,
        timeoutMs: 1000,
        emptyBeforeRun: ['.cache'],
        fixable: { outputFiles: ['src/**'], after: [lint] },
        takesToolArgs: true,
      })
      expect(task).toEqual({
        name: 'a',
        description: 'does a',
        run,
        dependsOn: [other],
        teardown: [stop],
        after: [first],
        inputFiles: ['src/**'],
        configFiles: globs,
        outputFiles: ['dist/**'],
        granularity: 'related',
        isSafeToKill: true,
        timeoutMs: 1000,
        emptyBeforeRun: ['.cache'],
        fixable: { outputFiles: ['src/**'], after: [lint] },
        takesToolArgs: true,
      })
      expect(defineTask({ name: 'b', run, fixable: {} }).fixable).toEqual({ after: [] })
    })

    it('should freeze the task and its lists, apart from the lists it was given', () => {
      const inputFiles = ['a']
      const dependsOn = [defineTask({ name: 'b', run() {} })]
      const task = defineTask({ name: 'a', run() {}, inputFiles, dependsOn })
      expect(Object.isFrozen(task)).toBe(true)
      expect(Object.isFrozen(task.dependsOn)).toBe(true)
      expect(Object.isFrozen(task.teardown)).toBe(true)
      expect(Object.isFrozen(task.after)).toBe(true)
      expect(Object.isFrozen(task.inputFiles)).toBe(true)
      expect(Object.isFrozen(task.emptyBeforeRun)).toBe(true)
      expect(Object.isFrozen(inputFiles)).toBe(false)
      const fixAfter = [...dependsOn]
      const fixable = defineTask({
        name: 'c',
        run() {},
        fixable: { outputFiles: inputFiles, after: fixAfter },
      }).fixable!
      expect(Object.isFrozen(fixable)).toBe(true)
      expect(Object.isFrozen(fixable.after)).toBe(true)
      expect(Object.isFrozen(fixable.outputFiles)).toBe(true)
      expect(fixable.after).not.toBe(fixAfter)
      inputFiles.push('b')
      expect(task.inputFiles).toEqual(['a'])
    })
  })

  describe('checks', () => {
    const run = () => {}

    it('should refuse what is not an object', () => {
      expect(() => {
        return defineTask(null as never)
      }).toThrow('defineTask: expected an object of options, got null')
    })

    it('should refuse an option that it does not know', () => {
      expect(() => {
        return defineTask({ name: 'a', run, dependOn: [] } as never)
      }).toThrow('defineTask(a): unknown option `dependOn`')
    })

    it.each([[''], ['a b'], [' a'], [1]])('should refuse the name %j', (name) => {
      expect(() => {
        return defineTask({ name, run } as never)
      }).toThrow('defineTask: `name` must be a non-empty string without whitespace')
    })

    it('should take a summary of one line, and a description of one line or several, which it joins', () => {
      const task = defineTask({
        name: 'a',
        run,
        summary: 'Does a.',
        description: ['Reads b.', 'With --fix, repairs a.'],
      })
      expect(task).toMatchObject({ summary: 'Does a.', description: 'Reads b.\nWith --fix, repairs a.' })
      expect(defineTask({ name: 'a', run, description: 'Reads b.' }).description).toBe('Reads b.')
    })

    it('should take an alias, and refuse one that is empty, has whitespace or is no string', () => {
      expect(defineTask({ name: 'a', run, alias: 'x' }).alias).toBe('x')
      expect(defineTask({ name: 'a', run })).not.toHaveProperty('alias')
      for (const alias of [1, '', 'a b', ['x']]) {
        expect(() => {
          return defineTask({ name: 'a', run, alias } as never)
        }).toThrow('defineTask(a): `alias` must be a non-empty string without whitespace')
      }
    })

    it('should refuse a summary that is not one line of text', () => {
      for (const summary of [1, 'a\nb', ['a']]) {
        expect(() => {
          return defineTask({ name: 'a', run, summary } as never)
        }).toThrow('defineTask(a): `summary` must be a string of one line')
      }
    })

    it('should refuse a description that is not a line of text, or a list of them', () => {
      for (const description of [1, 'a\nb', [], ['a', 2], ['a', 'b\nc']]) {
        expect(() => {
          return defineTask({ name: 'a', run, description } as never)
        }).toThrow('defineTask(a): `description` must be a line of text, or a list of them')
      }
    })

    it('should refuse a run that is not a function', () => {
      expect(() => {
        return defineTask({ name: 'a', run: 'yarn x' } as never)
      }).toThrow('defineTask(a): `run` must be a function')
    })

    it.each([['dependsOn'], ['teardown'], ['after']])(
      'should refuse a %s that is not a list of tasks',
      (option) => {
        expect(() => {
          return defineTask({ name: 'a', run, [option]: 'b' } as never)
        }).toThrow(`defineTask(a): \`${option}\` must be a list of tasks made by defineTask`)
        expect(() => {
          return defineTask({ name: 'a', run, [option]: [{ name: 'b' }] } as never)
        }).toThrow(`defineTask(a): \`${option}\` must be a list of tasks made by defineTask`)
      }
    )

    it('should refuse a task that is both a dependency and a teardown', () => {
      const b = defineTask({ name: 'b', run })
      expect(() => {
        return defineTask({ name: 'a', run, dependsOn: [b], teardown: [b] })
      }).toThrow('defineTask(a): b is both in `dependsOn` and in `teardown`')
    })

    it('should refuse a task that is both a dependency and in after', () => {
      const b = defineTask({ name: 'b', run })
      expect(() => {
        return defineTask({ name: 'a', run, dependsOn: [b], after: [b] })
      }).toThrow('defineTask(a): b is both in `dependsOn` and in `after`')
    })

    it('should refuse a task that is both in after and in fixable.after, or a dependency and in it', () => {
      const b = defineTask({ name: 'b', run })
      expect(() => {
        return defineTask({ name: 'a', run, after: [b], fixable: { after: [b] } })
      }).toThrow('defineTask(a): b is both in `after` and in `fixable.after`')
      expect(() => {
        return defineTask({ name: 'a', run, dependsOn: [b], fixable: { after: [b] } })
      }).toThrow('defineTask(a): b is both in `dependsOn` and in `fixable.after`')
    })

    it('should refuse a fixable that is not an object of what it knows', () => {
      const message = 'defineTask(a): `fixable` must be an object'
      expect(() => {
        return defineTask({ name: 'a', run, fixable: true } as never)
      }).toThrow(message)
      expect(() => {
        return defineTask({ name: 'a', run, fixable: null } as never)
      }).toThrow(message)
      expect(() => {
        return defineTask({ name: 'a', run, fixable: [] } as never)
      }).toThrow(message)
      expect(() => {
        return defineTask({ name: 'a', run, fixable: { outputFile: ['x'] } } as never)
      }).toThrow('defineTask(a): unknown option `fixable.outputFile`')
      expect(() => {
        return defineTask({ name: 'a', run, fixable: { outputFiles: [] } })
      }).toThrow(
        'defineTask(a): `fixable.outputFiles` must be a non-empty list of globs, or a function that gives them'
      )
      expect(() => {
        return defineTask({ name: 'a', run, fixable: { after: [{ name: 'b' }] } } as never)
      }).toThrow('defineTask(a): `fixable.after` must be a list of tasks made by defineTask')
    })

    it('should refuse a fixable group', () => {
      expect(() => {
        return defineTask({ name: 'a', fixable: {} })
      }).toThrow('defineTask(a): a group (a task without `run`) cannot have `fixable`')
    })

    it.each([['inputFiles'], ['configFiles'], ['outputFiles']])(
      'should refuse %s that are not globs or a function',
      (option) => {
        const message = `defineTask(a): \`${option}\` must be a non-empty list of globs, or a function that gives them`
        expect(() => {
          return defineTask({ name: 'a', run, [option]: 'src/**' } as never)
        }).toThrow(message)
        expect(() => {
          return defineTask({ name: 'a', run, [option]: [] } as never)
        }).toThrow(message)
        expect(() => {
          return defineTask({ name: 'a', run, [option]: [''] } as never)
        }).toThrow(message)
        expect(() => {
          return defineTask({ name: 'a', run, [option]: ['!'] } as never)
        }).toThrow(message)
        expect(() => {
          return defineTask({ name: 'a', run, [option]: [1] } as never)
        }).toThrow(message)
      }
    )

    it('should refuse a granularity it does not know', () => {
      expect(() => {
        return defineTask({ name: 'a', run, inputFiles: ['x'], granularity: 'line' } as never)
      }).toThrow("defineTask(a): `granularity` must be 'file', 'related' or 'whole'")
    })

    it('should refuse a granularity without input files', () => {
      expect(() => {
        return defineTask({ name: 'a', run, granularity: 'file' })
      }).toThrow('defineTask(a): `granularity` needs `inputFiles`: it says how the result depends on them')
    })

    it('should refuse an isSafeToKill that is not a boolean', () => {
      expect(() => {
        return defineTask({ name: 'a', run, isSafeToKill: 'yes' } as never)
      }).toThrow('defineTask(a): `isSafeToKill` must be a boolean')
    })

    it('should refuse a takesToolArgs that is not a boolean, and one on a group', () => {
      expect(() => {
        return defineTask({ name: 'a', run, takesToolArgs: 'yes' } as never)
      }).toThrow('defineTask(a): `takesToolArgs` must be a boolean')
      expect(() => {
        return defineTask({ name: 'a', takesToolArgs: true })
      }).toThrow('defineTask(a): a group (a task without `run`) starts no tool: it cannot have `takesToolArgs`')
    })

    it.each([[0], [-1], [Number.NaN], [Number.POSITIVE_INFINITY], ['1000']])(
      'should refuse the timeoutMs %j',
      (timeoutMs) => {
        expect(() => {
          return defineTask({ name: 'a', run, timeoutMs } as never)
        }).toThrow('defineTask(a): `timeoutMs` must be a positive number')
      }
    )

    it('should refuse an emptyBeforeRun that is not a list of folders', () => {
      const message = 'defineTask(a): `emptyBeforeRun` must be a list of folders from the root'
      expect(() => {
        return defineTask({ name: 'a', run, emptyBeforeRun: '.cache' } as never)
      }).toThrow(message)
      expect(() => {
        return defineTask({ name: 'a', run, emptyBeforeRun: [''] })
      }).toThrow(message)
    })

    it('should refuse files on a group: a task without run reads and writes nothing', () => {
      expect(() => {
        return defineTask({ name: 'a', outputFiles: ['x'] })
      }).toThrow('defineTask(a): a group (a task without `run`) cannot have `outputFiles`')
      expect(() => {
        return defineTask({ name: 'a', inputFiles: ['x'] })
      }).toThrow('defineTask(a): a group (a task without `run`) cannot have `inputFiles`')
    })
  })
})
