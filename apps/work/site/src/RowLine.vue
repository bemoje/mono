<script setup lang="ts">
import type { SiteRow } from '../../src/page/statusPage'
import type { StatusColumn } from '../../src/page/statusPage'
import ValueList from './ValueList.vue'
import { age } from './ages'
import { computed } from 'vue'
import { data } from './siteState'
import { hitOf } from './rowSearch'
import { isNew } from './newness'
import { jumpTo } from './viewState'
import { labelOf } from './rowSearch'
import { newsOf } from './liveValues'
import { now } from './siteState'
import { onRowKey } from './rowKeys'
import { refOf } from './links'
import { setOpen } from './viewState'
import { stateOf } from './liveValues'
import { view } from './viewState'
import { wordsOf } from './rowSearch'

const props = defineProps<{ row: SiteRow; columns: readonly StatusColumn[]; isOpen: boolean }>()

const live = computed(() => {
  return data.value?.live ?? {}
})
const state = computed(() => {
  return stateOf(props.row, live.value, now.value, data.value?.quietMs ?? 0)
})
const news = computed(() => {
  return newsOf(props.row, live.value)
})
const newsAge = computed(() => {
  return news.value ? age(now.value, news.value) : ''
})
const hit = computed(() => {
  return props.isOpen ? undefined : hitOf(props.row, wordsOf(view.q))
})

/** A click on a link or a button does what that does, not open the row. */
function toggle(event: MouseEvent): void {
  if (!(event.target instanceof Element && event.target.closest('a,button'))) {
    setOpen(props.row, !props.isOpen)
  }
}

function followRef(event: MouseEvent): void {
  const ref = refOf(event)
  if (ref) {
    event.preventDefault()
    event.stopPropagation()
    jumpTo(ref)
  }
}
</script>

<template>
  <div class="row" :class="{ open: isOpen, flash: view.flash === row.id }" :data-row="row.id">
    <div
      class="line"
      data-line
      tabindex="0"
      :aria-expanded="isOpen"
      :aria-label="labelOf(row, columns, state, newsAge)"
      @click="toggle"
      @keydown="onRowKey($event, row, isOpen)">
      <v-icon class="chevron" icon="$next" size="x-small" />
      <span
        v-for="column in columns"
        :key="column.id"
        :class="{ title: column.id === 'title', right: column.right }">
        <template v-if="column.id === 'state'">
          <span v-if="state" class="st" :class="`st-${state.tone}`">{{ state.word }}</span>
        </template>
        <template v-else-if="column.id === 'title'">
          <v-chip v-if="isNew(row)" class="mr-1" size="x-small" color="success" label>new</v-chip>
          <!-- eslint-disable-next-line vue/no-v-html -- made on the server from Markdown with raw HTML off -->
          <span v-if="isOpen && row.full" class="full" @click="followRef" v-html="row.full.html" />
          <span v-else>{{ row.title }}</span>
        </template>
        <span v-else-if="column.id === 'news'" :key="news" class="age">{{ newsAge }}</span>
        <ValueList v-else :values="row.cells[column.id]" :row="row" />
      </span>
    </div>
    <div v-if="hit" class="hit">
      {{ hit.where }}: {{ hit.before }}<mark>{{ hit.word }}</mark
      >{{ hit.after }}
    </div>
  </div>
</template>

<style scoped>
.row {
  border-bottom: 1px solid rgba(var(--v-border-color), 0.06);
}

.line {
  display: grid;
  grid-template-columns: var(--cols);
  column-gap: 12px;
  align-items: start;
  min-height: 28px;
  padding: 5px 12px 4px 6px;
  cursor: pointer;
}

.line > * {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.line:hover,
.open > .line {
  background: rgba(var(--v-theme-primary), 0.06);
}

.flash > .line {
  animation: mark 0.6s ease-out;
}

.chevron {
  opacity: 0.6;
}

.open > .line > .chevron {
  transform: rotate(90deg);
}

.right {
  text-align: right;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.open > .line > .title {
  max-width: 900px;
  overflow: visible;
  white-space: normal;
}

.full :deep(p) {
  margin: 0 0 6px;
}

.full :deep(ul),
.full :deep(ol) {
  margin: 0 0 6px;
  padding-left: 18px;
}

.full :deep(pre) {
  padding: 6px 8px;
  white-space: pre-wrap;
  background: rgba(var(--v-theme-on-surface), 0.06);
  border-radius: 4px;
}

.age {
  display: inline-block;
  border-radius: 3px;
  font-variant-numeric: tabular-nums;
}

.hit {
  min-height: 20px;
  padding: 0 12px 3px 34px;
  font-size: 12px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

mark {
  color: inherit;
  background: rgba(var(--v-theme-warning), 0.4);
}
</style>
