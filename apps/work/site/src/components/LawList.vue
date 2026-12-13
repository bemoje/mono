<script setup lang="ts">
import { activeChip } from '../stores/lawState'
import { computed } from 'vue'
import { copyName } from '../stores/lawState'
import { selectedRow } from '../stores/lawState'
import { moveBy } from '../stores/lawState'
import { moveByGroup } from '../stores/lawState'
import { pinSelection } from '../stores/lawState'
import { rowElementId } from '../utils/focusList'
import { selectName } from '../stores/placeState'
import { selectedName } from '../stores/placeState'
import { shownRows } from '../stores/lawState'
import { useKeys } from '../composables/useKeys'
import { useScrollToRow } from '../composables/useScrollToRow'
import { watch } from 'vue'

/** The law book as a table, the law in doubt first; a row is an option of the shell's listbox. */
const emptyWords = computed(() => {
  return activeChip.value === 'repealed' ? 'No law is repealed.' : 'The book holds no law yet: make one with m.'
})

useKeys('list', {
  next: () => {
    return moveBy(1)
  },
  previous: () => {
    return moveBy(-1)
  },
  nextGroup: () => {
    return moveByGroup(1)
  },
  previousGroup: () => {
    return moveByGroup(-1)
  },
  copy: copyName,
})

useScrollToRow(() => {
  return selectedRow.value?.name
})

watch([selectedName, selectedRow], pinSelection, { immediate: true })
</script>

<template>
  <table class="g" role="presentation">
    <colgroup>
      <col class="k-law" />
      <col class="k-severity" />
      <col />
      <col class="k-open" />
      <col class="k-made" />
    </colgroup>
    <thead aria-hidden="true">
      <tr>
        <th scope="col">Law</th>
        <th scope="col">Severity</th>
        <th scope="col">The law</th>
        <th scope="col">Open</th>
        <th scope="col" class="t">Made</th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="row in shownRows"
        :id="rowElementId(row.name)"
        :key="row.name"
        role="option"
        :aria-selected="row.name === selectedRow?.name"
        :class="{ sel: row.name === selectedRow?.name, dim: row.isDim }"
        @click="selectName(row.name)">
        <td class="id">{{ row.label }}</td>
        <td>
          <span :class="['pill', `p-${row.severity.tone}`]"
            ><span v-if="row.severity.isDot" class="dot"></span>{{ row.severity.text }}</span
          >
        </td>
        <td class="title">
          <div class="cut">
            {{ row.text }} <span v-if="row.from" class="meta">{{ row.from }}</span>
          </div>
        </td>
        <td>
          <span v-for="pill in row.open" :key="pill.text" :class="['pill', `p-${pill.tone}`]"
            ><span v-if="pill.isDot" class="dot"></span>{{ pill.text }}</span
          >
        </td>
        <td class="t">{{ row.made }}</td>
      </tr>
    </tbody>
  </table>
  <div v-if="shownRows.length === 0" class="row empty">
    <span class="meta">{{ emptyWords }}</span>
  </div>
</template>
