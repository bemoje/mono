import type { Choice } from '@inquirer/core/list'
import type { Context } from '@inquirer/type'
import type { SearchCheckboxConfig } from './types/SearchCheckboxConfig'
import { asChoice } from './internal/asChoice'
import { createPrompt } from '@inquirer/core'
import figures from '@inquirer/figures'
import { isDownKey } from '@inquirer/core'
import { isEnterKey } from '@inquirer/core'
import { isTabKey } from '@inquirer/core'
import { isUpKey } from '@inquirer/core'
import { makeTheme } from '@inquirer/core'
import { rankByKeywords } from './rankByKeywords'
import { styleText } from 'node:util'
import { useKeypress } from '@inquirer/core'
import { useMemo } from '@inquirer/core'
import { usePrefix } from '@inquirer/core'
import { useState } from '@inquirer/core'

const prompt = createPrompt((config: SearchCheckboxConfig<unknown>, done: (value: unknown[]) => void) => {
  const { pageSize = 10, required = false } = config
  const theme = makeTheme({})
  const all = useMemo(() => {
    return config.choices.map((given) => {
      const choice = asChoice<unknown, Choice<unknown> & { checked?: boolean }>(given)
      const name = choice.name ?? String(choice.value)
      return { ...choice, name, short: choice.short ?? name }
    })
  }, [config.choices])
  const [status, setStatus] = useState<'idle' | 'done'>('idle')
  const [term, setTerm] = useState('')
  const [cursor, setCursor] = useState(0)
  const [checked, setChecked] = useState(() => {
    return new Set(
      all.flatMap((choice, index) => {
        return choice.checked ? [index] : []
      })
    )
  })
  const [error, setError] = useState<string | undefined>(undefined)
  const prefix = usePrefix({ status, theme })

  const matches = rankByKeywords(
    term,
    all.map((choice) => {
      return choice.name
    })
  )
  const active = matches[Math.min(cursor, matches.length - 1)]

  useKeypress((key, rl) => {
    if (isEnterKey(key)) {
      if (required && !checked.size) {
        // The line was submitted and cleared: what was typed is given back
        rl.write(term)
        setError('Check at least one choice.')
        return
      }
      setStatus('done')
      done(
        all
          .filter((_, index) => {
            return checked.has(index)
          })
          .map((choice) => {
            return choice.value
          })
      )
      return
    }
    if (isUpKey(key) || isDownKey(key) || isTabKey(key)) {
      // These keys are not typed into the search: the line is put back as it was
      rl.clearLine(0)
      rl.write(term)
      if (isTabKey(key)) {
        if (active && !all[active.index].disabled) {
          const toggled = new Set(checked)
          if (!toggled.delete(active.index)) {
            toggled.add(active.index)
          }
          setChecked(toggled)
          setError(undefined)
        }
      } else if (matches.length) {
        const at = Math.min(cursor, matches.length - 1)
        setCursor(isUpKey(key) ? Math.max(at - 1, 0) : Math.min(at + 1, matches.length - 1))
      }
      return
    }
    if (rl.line !== term) {
      setTerm(rl.line)
      setCursor(0)
      setError(undefined)
    }
  })

  const message = theme.style.message(config.message, status)
  if (status === 'done') {
    const answer = all
      .filter((_, index) => {
        return checked.has(index)
      })
      .map((choice) => {
        return choice.short
      })
      .join(', ')
    return [prefix, message, theme.style.answer(answer)].filter(Boolean).join(' ')
  }

  const at = Math.min(cursor, matches.length - 1)
  const first = Math.max(0, Math.min(at - Math.floor(pageSize / 2), matches.length - pageSize))
  const page = matches
    .slice(first, first + pageSize)
    .map(({ index, name }) => {
      const choice = all[index]
      const isActive = index === active?.index
      const box = checked.has(index) ? styleText('green', figures.circleFilled) : figures.circle
      const line = `${isActive ? figures.pointer : ' '}${box} ${name}`
      if (choice.disabled) {
        return styleText('dim', `${line} ${typeof choice.disabled === 'string' ? choice.disabled : '(disabled)'}`)
      }
      return isActive ? theme.style.highlight(line) : line
    })
    .join('\n')
  const description = active && all[active.index].description
  const header = [prefix, message, styleText('cyan', term)].filter(Boolean).join(' ').trimEnd()
  const body = [
    matches.length ? page : theme.style.error('No choice has every word typed.'),
    ' ',
    description ? styleText('cyan', description) : '',
    error ? theme.style.error(error) : '',
    theme.style.keysHelpTip([
      ['type', 'filter'],
      ['↑↓', 'navigate'],
      ['tab', 'check'],
      ['⏎', 'submit'],
    ]),
  ]
    .filter(Boolean)
    .join('\n')
    .trimEnd()
  return [header, body]
})

/**
 * A prompt of `@inquirer/core` that checks any number of choices, where what is typed narrows the choices to those
 * whose names have every word of it, best first and highlighted (`rankByKeywords`). Tab checks or unchecks the choice
 * under the cursor, so that a space separates the words typed, and enter submits. It resolves to the values checked, in
 * the order of the choices, and rejects as the prompts of `@inquirer/prompts` do when it is cancelled
 * (`ExitPromptError`).
 */
export const searchCheckbox = prompt as <Value>(
  config: SearchCheckboxConfig<Value>,
  context?: Context
) => Promise<Value[]>
