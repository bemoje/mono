<script setup lang="ts">
import FilterField from './FilterField.vue'
import type { ReportRow } from '../../../src/server/siteReports'
import { cellText } from '../utils/reportTable'
import { computed } from 'vue'
import { hasLongWord } from '../utils/reportTable'
import { rowsInView } from '../utils/reportTable'
import { setTableWords } from '../stores/reportContent'
import { sortByColumn } from '../stores/reportContent'
import { views } from '../stores/reportContent'

// A report's rows as a table: a column sorts by a click, the words filter. What
// a report holds is only ever shown as text.
const props = defineProps<{
  /** The report's name: what its filter and sort are kept by. */
  name: string
  columns: readonly string[]
  /** The columns shown as percentages. */
  percents?: readonly string[]
  rows: readonly ReportRow[]
}>()

const view = computed(() => {
  return views[props.name]
})

const shown = computed(() => {
  return rowsInView(props.rows, props.columns, view.value, props.percents)
})

function sortStateOf(column: string): 'ascending' | 'descending' | undefined {
  const sort = view.value?.sort
  if (sort?.column !== column) {
    return undefined
  }
  return sort.isDescending ? 'descending' : 'ascending'
}
</script>

<template>
  <div class="row">
    <span class="meta">{{ shown.length }} of {{ rows.length }} rows</span>
    <span class="grow"></span>
    <FilterField
      verb="filter"
      :words="view?.words ?? ''"
      @change="(words: string) => setTableWords(name, words)" />
  </div>
  <div v-if="rows.length" class="data-scroll">
    <table class="g data">
      <thead>
        <tr>
          <th v-for="column in columns" :key="column" scope="col" :aria-sort="sortStateOf(column)">
            <button class="sort" type="button" @click="sortByColumn(name, column)">
              {{ column }}
              <span v-if="sortStateOf(column)" aria-hidden="true">{{
                sortStateOf(column) === 'ascending' ? '&#9650;' : '&#9660;'
              }}</span>
            </button>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, at) in shown" :key="at">
          <td v-for="column in columns" :key="column" :class="{ long: hasLongWord(row[column]) }">
            {{ cellText(row[column], { isPercent: percents?.includes(column) }) }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
