<script setup lang="ts">
import RowLine from './RowLine.vue'
import { columnsOf } from '../utils/rowGroups'
import { computed } from 'vue'
import { data } from '../stores/siteState'
import { emptyText } from '../utils/rowGroups'
import { foundElsewhere } from '../utils/rowGroups'
import { goTo } from '../stores/viewState'
import { gridOf } from '../utils/rowGroups'
import { groupsOf } from '../utils/rowGroups'
import { isOpen } from '../stores/viewState'
import { now } from '../stores/siteState'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { ref } from 'vue'
import { specOf } from '../utils/rowSearch'
import { tabCount } from '../utils/rowSearch'
import { view } from '../stores/viewState'
import { visibleRows } from '../utils/rowSearch'
import { width } from '../stores/siteState'
import { wordsOf } from '../utils/rowSearch'

/** News is marked (a fading flash) only once the page stands: not everything at its first drawing. */
const READY_MS = 3000

const isReady = ref(false)
let readyTimer: ReturnType<typeof setTimeout> | undefined

const spec = computed(() => {
  return specOf(data.value?.tabs ?? [], view.tab)
})
const columns = computed(() => {
  return spec.value ? columnsOf(spec.value, width.value) : []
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
const isSearching = computed(() => {
  return wordsOf(view.q).length > 0
})

/** The tab a group's heading jumps to, with its number. */
function jumpOf(tabId: string): { label: string; count: number } | undefined {
  const tab = specOf(data.value?.tabs ?? [], tabId)
  return tab && data.value ? { label: tab.label, count: tabCount(data.value.rows, tab, view) ?? 0 } : undefined
}

function toggleFold(groupId: string, isFolded: boolean): void {
  view.unfold[`${view.tab}/${groupId}`] = isFolded
}

onMounted(() => {
  readyTimer = setTimeout(() => {
    isReady.value = true
  }, READY_MS)
})

onUnmounted(() => {
  clearTimeout(readyTimer)
})
</script>

<template>
  <div class="list" data-list :class="{ live: isReady }" :style="{ '--cols': gridOf(columns) }">
    <div class="cols">
      <span />
      <span v-for="column in columns" :key="column.id" :class="{ right: column.right }">{{ column.label }}</span>
    </div>
    <template v-for="group in groups" :key="group.id">
      <div class="group">
        {{ group.label }}
        <span v-if="group.rows.length" class="count">{{ group.rows.length }}</span>
        <span v-if="group.note && group.rows.length">: {{ group.note }}</span>
        <span v-if="!group.rows.length">: {{ group.empty }}</span>
        <template v-if="group.jump && jumpOf(group.jump) && (jumpOf(group.jump)?.count ?? 0) > group.rows.length">
          ;
          <a href="#" @click.prevent="goTo(group.jump)"
            >all {{ jumpOf(group.jump)?.count }} are under {{ jumpOf(group.jump)?.label }}</a
          >
        </template>
        <v-btn
          v-if="group.isFoldable && group.rows.length && !isSearching"
          class="ml-2"
          size="x-small"
          variant="outlined"
          :aria-expanded="!group.isFolded"
          @click="toggleFold(group.id, group.isFolded)">
          {{ group.isFolded ? 'Show them' : 'Hide them' }}
        </v-btn>
      </div>
      <template v-if="!group.isFolded">
        <RowLine
          v-for="row in group.rows"
          :key="row.id"
          :row="row"
          :columns="columns"
          :is-open="isOpen(row, listed.length)" />
      </template>
    </template>
    <div v-if="listed.length === 0" class="empty">
      {{ empty }}
      <a v-for="found in elsewhere" :key="found.id" href="#" class="mr-2" @click.prevent="goTo(found.id)">
        {{ found.label }} {{ found.count }}
      </a>
    </div>
  </div>
</template>

<style scoped>
.list {
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 4px;
  overflow: hidden;
  font-size: 13px;
  line-height: 18px;
}

.cols {
  display: grid;
  grid-template-columns: var(--cols);
  column-gap: 12px;
  align-items: center;
  height: 26px;
  padding: 0 12px 0 6px;
  font-size: 11.5px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  background: rgba(var(--v-theme-on-surface), 0.04);
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.right {
  text-align: right;
}

.group {
  padding: 3px 12px 3px 34px;
  font-size: 11.5px;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  background: rgba(var(--v-theme-on-surface), 0.04);
  border-bottom: 1px solid rgba(var(--v-border-color), 0.06);
}

.group span {
  font-weight: 400;
}

.count {
  margin-left: 6px;
}

.empty {
  padding: 14px 34px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
