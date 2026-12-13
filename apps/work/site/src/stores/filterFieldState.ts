/** Whether the list's filter field has the focus: Esc then closes the filter, not a form open in the pane. */
import { ref } from 'vue'

/** Set while the filter field of the list in view has the focus. */
export const hasFilterFieldFocus = ref(false)
