import { describe } from 'vitest'
import { expect } from 'vitest'
import { isLongSleep } from '../../src/agents/shellCommands'
import { it } from 'vitest'

describe(isLongSleep.name, () => {
  it('should take sleep, Start-Sleep and timeout /t longer than 30 seconds, in all or in a loop', () => {
    const long = [
      'sleep 31',
      'sleep 1m',
      'cd x && sleep 45s',
      'Start-Sleep 60',
      'Start-Sleep -Seconds 60',
      'start-sleep -s:45',
      'Start-Sleep -Milliseconds 31000',
      'timeout /t 60',
      'timeout.exe /nobreak /t 60',
      'timeout //t 60',
      'sleep 20 && sleep 20',
      'sleep 20; Start-Sleep 11',
      'until [ -f done.txt ]; do sleep 5; done',
      'for i in 1 2 3; do\n  sleep 1\ndone',
      'while (!(Test-Path x)) { Start-Sleep 5 }',
      'do { Start-Sleep 2 } until ($done)',
      '1..10 | ForEach-Object { Start-Sleep 5 }',
    ]
    for (const command of long) {
      expect(isLongSleep(command), command).toBe(true)
    }
  })

  it('should take no shorter sleep, nor the word sleep where no command begins', () => {
    const notLong = [
      'sleep 30',
      'sleep 0.5',
      'sleep 15 && sleep 15',
      'Start-Sleep -Milliseconds 500',
      'timeout /t 30',
      'timeout 600 yarn test',
      'echo sleep 60',
      'git commit -m "sleep 60"',
      'grep -r "Start-Sleep 60" src',
      'yarn sleep 100',
      'sleep 5; while read line; do echo "$line"; done',
    ]
    for (const command of notLong) {
      expect(isLongSleep(command), command).toBe(false)
    }
  })
})
