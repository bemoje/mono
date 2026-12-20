<script setup lang="ts">
/**
 * The lists of a work or a task in the pane: a work's subtasks, the story, then the papers, rows of one listbox. A row
 * chosen is shown in the whole pane; the cursor is drawn only while the keys are on these lists.
 */
import KeyCap from './KeyCap.vue'
import ListRow from './ListRow.vue'
import type { WorkRow } from '../utils/workRows'
import { PANE_ROWS_ID } from '../utils/focusList'
import { computed } from 'vue'
import { cursorRow } from '../stores/workPaneState'
import { enterPane } from '../stores/workPaneState'
import { focusPaneRows } from '../utils/focusList'
import { isOnPaneLists } from '../stores/workPaneState'
import { noSubtasksWords } from '../utils/workRows'
import { nowMs } from '../stores/siteData'
import { onMounted } from 'vue'
import { openRow } from '../stores/workPaneState'
import { paperRowsInView } from '../stores/workPaneState'
import { rowElementId } from '../utils/focusList'
import { shortAge } from '../utils/times'
import { storyRowsInView } from '../stores/workPaneState'
import { subtaskProgress } from '../utils/workLook'
import { subtaskRowsInView } from '../stores/workPaneState'
import { timeText } from '../utils/times'
import { workInView } from '../stores/workPaneState'
import { workOrTaskNameOf } from '../utils/workNames'

const sections = computed(() => {
  const item = workInView.value
  const progress = item ? subtaskProgress(item) : undefined
  const subtasks =
    item?.kind === 'work'
      ? [
          {
            id: 'subtasks',
            title: 'Subtasks',
            count: progress ? `${progress.done} of ${progress.all}` : '0',
            keyAction: 'subtasks' as const,
            rows: subtaskRowsInView.value,
            note: '',
            none: noSubtasksWords(item),
          },
        ]
      : []
  return [
    ...subtasks,
    {
      id: 'story',
      title: 'Story',
      count: String(storyRowsInView.value.length),
      keyAction: 'story' as const,
      rows: storyRowsInView.value,
      note: 'newest first',
      none: `Nothing has happened on this ${item?.kind ?? 'work'} yet.`,
    },
    {
      id: 'papers',
      title: 'Papers',
      count: String(paperRowsInView.value.length),
      keyAction: undefined,
      rows: paperRowsInView.value,
      note: 'gate logs among them, newest first',
      none: 'No paper yet.',
    },
  ]
})

const listLabel = computed(() => {
  return workInView.value ? `The rows of ${workOrTaskNameOf(workInView.value)}` : ''
})

const activeRowId = computed(() => {
  return isOnPaneLists.value && cursorRow.value ? rowElementId(cursorRow.value.name) : undefined
})

function firstCellText(row: WorkRow): string {
  if (row.section === 'subtasks') {
    return row.label
  }
  if (row.isNow) {
    return 'now'
  }
  return row.at ? timeText(nowMs.value, row.at, 'short') : ''
}

function lastCellText(row: WorkRow): string {
  if (row.section === 'subtasks') {
    return row.at ? timeText(nowMs.value, row.at, 'short') : ''
  }
  return row.since ? shortAge(nowMs.value, row.since) : ''
}

function cursorRowName(): string | undefined {
  return isOnPaneLists.value ? cursorRow.value?.name : undefined
}

/** Back from a row with the keys: the lists take the focus, the cursor in view. */
onMounted(() => {
  if (isOnPaneLists.value && cursorRow.value) {
    focusPaneRows()
    document.getElementById(rowElementId(cursorRow.value.name))?.scrollIntoView({ block: 'nearest' })
  }
})
</script>

<template>
  <div
    :id="PANE_ROWS_ID"
    class="rows work-rows"
    role="listbox"
    tabindex="0"
    :aria-label="listLabel"
    :aria-activedescendant="activeRowId"
    @focus="enterPane">
    <template v-for="section in sections" :key="section.id">
      <div class="gh">
        {{ section.title }}<span class="mono">{{ section.count }}</span
        ><span class="grow"></span><span v-if="section.note" class="note">{{ section.note }}</span
        ><KeyCap v-if="section.keyAction" scope="work" :action="section.keyAction" />
      </div>
      <div v-if="section.rows.length === 0" class="row empty">
        <span class="meta">{{ section.none }}</span>
      </div>
      <table v-else class="g tight" role="presentation">
        <colgroup>
          <col class="k-first" />
          <col class="k-pill" />
          <col />
          <col class="k-meta" />
          <col class="k-age" />
        </colgroup>
        <tbody>
          <ListRow
            v-for="row in section.rows"
            :key="row.name"
            :name="row.name"
            :is-dim="row.isDim"
            :selected-row-name="cursorRowName"
            @select="openRow">
            <td class="id">{{ firstCellText(row) }}</td>
            <td>
              <span :class="['pill', `p-${row.tone}`]"
                ><span :class="row.mark"></span><span class="cut">{{ row.pill }}</span></span
              >
            </td>
            <td class="title">
              <div class="row">
                <span class="cut"
                  ><b v-if="row.bold">{{ row.bold }}</b
                  >{{ ' ' }}<span v-if="row.mono" class="mono">{{ row.mono }}</span
                  >{{ ' ' }}{{ row.title }}</span
                >
                <span v-if="row.note" class="meta keep">{{ row.note }}</span>
              </div>
            </td>
            <td class="id">{{ row.meta }}</td>
            <td class="t">{{ lastCellText(row) }}</td>
          </ListRow>
        </tbody>
      </table>
    </template>
  </div>
</template>
