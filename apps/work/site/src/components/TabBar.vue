<script setup lang="ts">
import { computed } from 'vue'
import { data } from '../stores/siteState'
import { goTo } from '../stores/viewState'
import { matchesAll } from '../utils/rowSearch'
import { showForm } from '../stores/formState'
import { specOf } from '../utils/rowSearch'
import { tabCount } from '../utils/rowSearch'
import { view } from '../stores/viewState'
import { wordsOf } from '../utils/rowSearch'

const tabs = computed(() => {
  return data.value?.tabs ?? []
})
const spec = computed(() => {
  return specOf(tabs.value, view.tab)
})
const isSearching = computed(() => {
  return wordsOf(view.q).length > 0
})

function countOf(tabId: string): number | undefined {
  const tab = specOf(tabs.value, tabId)
  return tab && data.value ? tabCount(data.value.rows, tab, view) : undefined
}

/** A chip's number: the rows of its group that the search finds. */
function inGroup(groupId: string): number {
  const words = wordsOf(view.q)
  return (data.value?.rows ?? []).filter((row) => {
    return row.tab === view.tab && row.group === groupId && matchesAll(row, words)
  }).length
}
</script>

<template>
  <div>
    <v-tabs :model-value="view.tab" density="compact" @update:model-value="goTo(String($event))">
      <v-tab v-for="tab in tabs" :key="tab.id" :value="tab.id" class="text-none">
        {{ tab.label }}
        <v-badge
          v-if="countOf(tab.id) !== undefined"
          inline
          :content="countOf(tab.id)"
          :color="tab.id === 'waiting' && !isSearching && (countOf(tab.id) ?? 0) > 0 ? 'error' : 'grey'" />
      </v-tab>
    </v-tabs>
    <v-chip-group v-if="spec?.chips" v-model="view.cats" multiple class="mt-2">
      <v-chip
        v-for="group in spec.groups"
        :key="group.id"
        :value="group.id"
        size="small"
        filter
        variant="outlined">
        {{ group.label }}
        <span class="ml-2 text-medium-emphasis">{{ inGroup(group.id) }}</span>
      </v-chip>
    </v-chip-group>
    <v-switch
      v-if="spec?.id === 'timeline'"
      v-model="view.noise"
      class="mt-2"
      density="compact"
      hide-details
      color="primary"
      label="agents dispatched and joined, sessions started" />
    <div v-if="spec?.id === 'laws'" class="mt-2 d-flex ga-2">
      <v-btn size="small" variant="outlined" class="text-none" @click="showForm({ name: 'law', draft: {} })"
        >Make a law</v-btn
      >
      <v-btn size="small" variant="outlined" class="text-none" @click="showForm({ name: 'situation' })"
        >Describe a situation</v-btn
      >
    </div>
  </div>
</template>
