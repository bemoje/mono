<script setup lang="ts">
import { age } from '../utils/ages'
import { clock } from '../utils/ages'
import { closeAllRows } from '../stores/viewState'
import { computed } from 'vue'
import { data } from '../stores/siteState'
import { error } from '../stores/siteState'
import { followSearchKey } from '../utils/searchKey'
import { hasOpenRows } from '../stores/viewState'
import { now } from '../stores/siteState'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { showForm } from '../stores/formState'
import { shownForm } from '../stores/formState'
import { specOf } from '../utils/rowSearch'
import { useTemplateRef } from 'vue'
import { view } from '../stores/viewState'

const SHOWS = [
  { value: 'open', label: 'Open' },
  { value: 'done', label: 'Done' },
  { value: 'all', label: 'All' },
] as const

const search = useTemplateRef<{ focus: () => void }>('search')

const made = computed(() => {
  if (!data.value) {
    return ''
  }
  const ago = age(now.value, data.value.madeAt)
  return `made ${clock(data.value.madeAt)}, ${ago === 'now' ? 'just now' : `${ago} ago`}`
})

const hasFilter = computed(() => {
  const spec = specOf(data.value?.tabs ?? [], view.tab)
  return Boolean(spec && !spec.chips && !spec.filterless)
})

let stopKey: (() => void) | undefined

/** Shift+Alt+Home closes every open row, from anywhere on the page but a dialog, whose own keys win. */
function onCloseKey(event: KeyboardEvent): void {
  const isCloseKey = event.key === 'Home' && event.shiftKey && event.altKey && !event.ctrlKey && !event.metaKey
  if (isCloseKey && !view.dialog && !shownForm.value && hasOpenRows()) {
    event.preventDefault()
    closeAllRows()
  }
}

onMounted(() => {
  stopKey = followSearchKey(() => {
    search.value?.focus()
  })
  window.addEventListener('keydown', onCloseKey)
})

onUnmounted(() => {
  stopKey?.()
  window.removeEventListener('keydown', onCloseKey)
})
</script>

<template>
  <v-app-bar density="compact" flat border>
    <span class="text-subtitle-1 font-weight-bold ml-4 mr-2">Work</span>
    <span class="text-subtitle-1 mr-4">{{ data?.repoName }}</span>
    <span class="text-medium-emphasis text-body-2 mr-4">{{ made }}</span>
    <span v-if="error" class="text-error text-body-2 mr-4">{{ error }}</span>
    <v-spacer />
    <v-text-field
      ref="search"
      v-model="view.q"
      class="search"
      density="compact"
      variant="outlined"
      hide-details
      clearable
      single-line
      autocomplete="off"
      placeholder="Search everything: w-7, Q15, LAW-4, a file name, a word  ( / )"
      @keydown.esc="view.q = ''" />
    <v-btn-toggle
      v-if="hasFilter"
      v-model="view.show"
      class="ml-4"
      density="compact"
      variant="outlined"
      mandatory
      divided>
      <v-btn v-for="show in SHOWS" :key="show.value" :value="show.value" size="small">{{ show.label }}</v-btn>
    </v-btn-toggle>
    <v-btn
      class="ml-4 text-none"
      size="small"
      variant="outlined"
      prepend-icon="$collapse"
      title="Close all rows (Shift+Alt+Home)"
      :disabled="!hasOpenRows()"
      @click="closeAllRows"
      >Close all</v-btn
    >
    <v-btn class="ml-2 text-none" size="small" variant="outlined" @click="showForm({ name: 'event' })"
      >Record</v-btn
    >
    <v-btn class="ml-2 mr-4 text-none" size="small" variant="outlined" @click="showForm({ name: 'open-piece' })"
      >Open a piece</v-btn
    >
  </v-app-bar>
</template>

<style scoped>
.search {
  max-width: 560px;
  min-width: 200px;
}
</style>
