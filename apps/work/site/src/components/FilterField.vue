<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { computed } from 'vue'
import { focusList } from '../utils/focusList'
import { hasFilterFieldFocus } from '../stores/filterFieldState'
import { nextTick } from 'vue'
import { onBeforeUnmount } from 'vue'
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
const isFieldOpen = ref(false)
const isFiltering = computed(() => {
  return isFieldOpen.value || props.words !== ''
})

function backToList(): void {
  field.value?.blur()
  focusList()
}

async function openFieldAndFocus(): Promise<void> {
  isFieldOpen.value = true
  await nextTick()
  field.value?.focus()
}

function clearAndCloseFilter(): void {
  emit('change', '')
  isFieldOpen.value = false
  backToList()
}

function onFocus(): void {
  hasFilterFieldFocus.value = true
}

function onBlur(): void {
  hasFilterFieldFocus.value = false
  isFieldOpen.value = false
}

function onInput(event: Event): void {
  // The cast holds because the listener is the input's own
  emit('change', (event.target as HTMLInputElement).value)
}

// A field removed while it has the focus may say no blur
onBeforeUnmount(onBlur)

useKeys('list', { filter: openFieldAndFocus })
useKeys('form', { close: clearAndCloseFilter }, () => {
  return hasFilterFieldFocus.value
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
      @input="onInput"
      @focus="onFocus"
      @blur="onBlur" />
  </form>
  <button v-else class="btn gh" type="button" @click="openFieldAndFocus">
    <KeyCap scope="list" action="filter" /> {{ verb }}
  </button>
</template>
