<script setup lang="ts">
/** The law book as a table, the law in doubt first; a row is an option of the shell's listbox. */
import ListRow from './ListRow.vue'
import { activeChip } from '../stores/lawState'
import { computed } from 'vue'
import { copyName } from '../stores/lawState'
import { selectedRow } from '../stores/lawState'
import { keyLabelOf } from '../utils/keyLabels'
import { moveBy } from '../stores/lawState'
import { moveByGroup } from '../stores/lawState'
import { pinSelection } from '../stores/lawState'
import { selectName } from '../stores/placeState'
import { selectedName } from '../stores/placeState'
import { shownRows } from '../stores/lawState'
import { useListKeys } from '../composables/useListKeys'
import { watch } from 'vue'

const emptyWords = computed(() => {
  return activeChip.value === 'repealed'
    ? 'No law is repealed.'
    : `The book holds no law yet: make one with ${keyLabelOf('selectedThing', 'makeLaw')}.`
})

function selectedRowName(): string | undefined {
  return selectedRow.value?.name
}

useListKeys({ moveBy, moveByGroup, copyName, selectedRowName })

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
      <ListRow
        v-for="row in shownRows"
        :key="row.name"
        :name="row.name"
        :is-dim="row.isDim"
        :selected-row-name="selectedRowName"
        @select="selectName">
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
      </ListRow>
    </tbody>
  </table>
  <div v-if="shownRows.length === 0" class="row empty">
    <span class="meta">{{ emptyWords }}</span>
  </div>
</template>
