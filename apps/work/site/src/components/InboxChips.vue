<script setup lang="ts">
import { CHIPS } from '../stores/inboxState'
import { chip } from '../stores/inboxState'
import { computed } from 'vue'
import { counts } from '../stores/inboxState'
import { nextChip } from '../stores/inboxState'
import { nextTick } from 'vue'
import { ref } from 'vue'
import { setChip } from '../stores/inboxState'
import { setWords } from '../stores/inboxState'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'
import { words } from '../stores/inboxState'

/** The chips of the Inbox and its filter: `/` types in the field, Enter keeps what it narrowed, Esc gives the list back. */
const field = useTemplateRef<HTMLInputElement>('field')
const isOpen = ref(false)
const hasFocus = ref(false)
const isFiltering = computed(() => {
  return isOpen.value || words.value !== ''
})

function countOf(id: string): number {
  return (
    {
      '': counts.value.all,
      'needs': counts.value.needs,
      'work': counts.value.work,
      'pieces': counts.value.pieces,
    }[id] ?? 0
  )
}

function toneOf(id: string): string {
  return id === '' ? 'mono c-idle' : id === 'needs' && counts.value.needs > 0 ? 'mono c-attn' : 'mono'
}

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
  setWords('')
  isOpen.value = false
  backToList()
}

useKeys('list', { filter: startFilter, nextChip })
useKeys('form', { close: stopFilter }, () => {
  return hasFocus.value
})
</script>

<template>
  <div class="tools">
    <button
      v-for="each in CHIPS"
      :key="each.id"
      type="button"
      :class="['chip', { on: chip === each.id }]"
      :aria-pressed="chip === each.id"
      @click="setChip(each.id)">
      {{ each.label }} <span :class="toneOf(each.id)">{{ countOf(each.id) }}</span>
    </button>
    <span class="grow"></span>
    <form v-if="isFiltering" class="filter" @submit.prevent="backToList">
      <input
        ref="field"
        class="in"
        type="text"
        autocomplete="off"
        spellcheck="false"
        aria-label="Filter the list"
        placeholder="Filter"
        :value="words"
        @input="setWords(($event.target as HTMLInputElement).value)"
        @focus="hasFocus = true"
        @blur="((hasFocus = false), (isOpen = false))" />
    </form>
    <span v-else class="meta"><span class="kbd">/</span> filter</span>
  </div>
</template>
