<script setup lang="ts">
import { computed } from 'vue'
import { data } from './siteState'
import { emptyText } from './rowGroups'
import { foundElsewhere } from './rowGroups'
import { goTo } from './viewState'
import { groupsOf } from './rowGroups'
import { now } from './siteState'
import { specOf } from './rowSearch'
import { view } from './viewState'
import { visibleRows } from './rowSearch'

const spec = computed(() => {
  return specOf(data.value?.tabs ?? [], view.tab)
})
const listed = computed(() => {
  return data.value && spec.value ? visibleRows(data.value.rows, spec.value, view) : []
})
const groups = computed(() => {
  return spec.value ? groupsOf(listed.value, spec.value, view, now.value) : []
})
const elsewhere = computed(() => {
  return data.value && spec.value ? foundElsewhere(data.value.rows, data.value.tabs, spec.value, view) : []
})
const empty = computed(() => {
  return spec.value ? emptyText(spec.value, view, elsewhere.value.length > 0) : ''
})
</script>

<template>
  <div>
    <section v-for="group in groups" :key="group.id">
      <div class="font-weight-bold">
        {{ group.label }} <span>{{ group.rows.length }}</span>
      </div>
      <div v-for="row in group.rows" :key="row.id">{{ row.title }}</div>
    </section>
    <div v-if="listed.length === 0">
      {{ empty }}
      <a v-for="found in elsewhere" :key="found.id" href="#" @click.prevent="goTo(found.id)">
        {{ found.label }} {{ found.count }}
      </a>
    </div>
  </div>
</template>
