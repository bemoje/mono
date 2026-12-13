<script setup lang="ts">
import { computed } from 'vue'
import { nextTick } from 'vue'
import { ref } from 'vue'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'

/**
 * The words that narrow a list: `/` or its button types in the field, Enter keeps what it narrowed, Esc gives the
 * list back. Shared by the lists of the Inbox (`filter`) and of Activity (`find`).
 */
const props = defineProps<{ words: string; verb: string }>()
const emit = defineEmits<{ change: [words: string] }>()

const field = useTemplateRef<HTMLInputElement>('field')
const isOpen = ref(false)
const hasFocus = ref(false)
const isFiltering = computed(() => {
  return isOpen.value || props.words !== ''
})

function backToList(): void {
  field.value?.blur()
  field.value?.closest('.list')?.querySelector<HTMLElement>('[role=listbox]')?.focus({ preventScroll: true })
}

async function startFilter(): Promise<void> {
  isOpen.value = true
  await nextTick()
  field.value?.focus()
}

function stopFilter(): void {
  emit('change', '')
  isOpen.value = false
  backToList()
}

useKeys('list', { filter: startFilter })
useKeys('form', { close: stopFilter }, () => {
  return hasFocus.value
})
</script>

<template>
  <form v-if="isFiltering" class="filter" @submit.prevent="backToList">
    <input
      ref="field"
      class="in"
      type="text"
      autocomplete="off"
      spellcheck="false"
      :aria-label="`${verb} the list`"
      :placeholder="verb"
      :value="words"
      @input="emit('change', ($event.target as HTMLInputElement).value)"
      @focus="hasFocus = true"
      @blur="((hasFocus = false), (isOpen = false))" />
  </form>
  <button v-else class="btn gh" type="button" @click="startFilter"><span class="kbd">/</span> {{ verb }}</button>
</template>
