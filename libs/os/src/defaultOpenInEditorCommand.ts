import { isOSX } from './isOSX'
import { isVsCodeInstalled } from './isVsCodeInstalled'
import { isWindows } from './isWindows'
import { once } from 'es-toolkit/function/once'

/**
 * Get the default command to open a file in in a text editor.
 * If VSCode is installed, this is used. Otherwise, the default text editor of the OS is used.
 */
export const defaultOpenInEditorCommand = once(function defaultOpenInEditorCommand() {
  return isVsCodeInstalled() ? 'code -w' : isWindows() ? 'notepad' : isOSX() ? 'open -t' : 'xdg-open'
})
