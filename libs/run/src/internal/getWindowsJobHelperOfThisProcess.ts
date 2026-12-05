import startWindowsJobHelper from './startWindowsJobHelper'

let helperOfThisProcess: ReturnType<typeof startWindowsJobHelper> | undefined

/** The job helper of this process (`startWindowsJobHelper`): the first call starts it. */
export default function getWindowsJobHelperOfThisProcess(): ReturnType<typeof startWindowsJobHelper> {
  helperOfThisProcess ??= startWindowsJobHelper()
  return helperOfThisProcess
}
