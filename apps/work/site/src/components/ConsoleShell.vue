<script setup lang="ts">
import ConsoleStatusBar from './ConsoleStatusBar.vue'
import ConsoleTopBar from './ConsoleTopBar.vue'
import { computed } from 'vue'
import { reset } from '../stores/placeState'
import { rowIdOf } from '../stores/placeState'
import { selected } from '../stores/placeState'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'

/**
 * The frame of every place: the top bar, a list and a pane, the status bar. The places fill `head` (a piece's),
 * `tools`, `list`, `pane` and `keys`; an overlay goes in `overlay`. The list's rows are one stop of Tab, a
 * listbox: a row is an `option` with the id `rowIdOf` gives its name and `aria-selected`, and the selected one is
 * the active descendant.
 */
defineProps<{ place: string }>()

const rows = useTemplateRef<HTMLElement>('rows')

const activeRow = computed(() => {
  return selected.value ? rowIdOf(selected.value) : undefined
})

function focusList(): void {
  rows.value?.focus({ preventScroll: true })
}

/** Esc with the focus anywhere but the list, the pane's or a field's, brings it back to the list. */
function close(): boolean {
  const focused = document.activeElement
  if (!focused || focused === document.body || focused === rows.value) {
    return false
  }
  focusList()
  return true
}

useKeys('everywhere', {
  close,
  reset: () => {
    reset()
    focusList()
  },
})
</script>

<template>
  <div class="app frame">
    <ConsoleTopBar :place="place" />
    <slot name="head"></slot>
    <div class="body">
      <section class="list" aria-label="List">
        <slot name="tools"></slot>
        <div
          ref="rows"
          class="rows"
          role="listbox"
          tabindex="0"
          :aria-label="`The rows of ${place}`"
          :aria-activedescendant="activeRow">
          <slot name="list"></slot>
        </div>
      </section>
      <aside class="pane" aria-label="Pane">
        <slot name="pane"></slot>
      </aside>
    </div>
    <ConsoleStatusBar>
      <template #keys><slot name="keys"></slot></template>
    </ConsoleStatusBar>
    <slot name="overlay"></slot>
  </div>
</template>
