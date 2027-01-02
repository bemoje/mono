// the shells that have a wrapper of bfind: PowerShell is 7 and 5.1
const SHELLS = ['powershell', 'bash'] as const

export type Shell = (typeof SHELLS)[number]

export function isShell(name: string | undefined): name is Shell {
  return (SHELLS as readonly (string | undefined)[]).includes(name)
}
