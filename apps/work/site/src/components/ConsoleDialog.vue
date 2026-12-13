<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { onMounted } from 'vue'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'

/**
 * What every overlay of the console is: a native modal `<dialog>`, mounted only while it is open. The page behind
 * is inert, the focus stays inside, Esc closes it, and the focus goes back to where it was. Its keys are the
 * `overlay` scope of the table: a component inside handles the others (`Ctrl Enter`, the arrows).
 */
defineProps<{ labelledBy: string }>()
const emit = defineEmits<{ close: [] }>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
let focusedBefore: Element | null = null

function close(): void {
  emit('close')
}

useKeys('overlay', { close })

onMounted(() => {
  focusedBefore = document.activeElement
  dialog.value?.showModal()
})

onBeforeUnmount(() => {
  dialog.value?.close()
  if (focusedBefore instanceof HTMLElement && focusedBefore.isConnected) {
    focusedBefore.focus({ preventScroll: true })
  }
})
</script>

<template>
  <dialog ref="dialog" class="dlg" :aria-labelledby="labelledBy" @cancel.prevent="close">
    <slot></slot>
  </dialog>
</template>
