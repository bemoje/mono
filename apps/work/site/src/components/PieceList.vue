<script setup lang="ts">
/** A piece's list: its tasks, its story, then its papers, rows of the shell's listbox. */
import KeyCap from './KeyCap.vue'
import ListRow from './ListRow.vue'
import type { PieceRow } from '../utils/pieceRows'
import { shortAge } from '../utils/times'
import { openCloseForm } from '../stores/piecePageState'
import { computed } from 'vue'
import { copyName } from '../stores/piecePageState'
import { selectedRow } from '../stores/piecePageState'
import { goToSection } from '../stores/piecePageState'
import { isPieceMissing } from '../stores/piecePageState'
import { moveBy } from '../stores/piecePageState'
import { moveBySection } from '../stores/piecePageState'
import { noTasksWords } from '../utils/pieceRows'
import { nowMs } from '../stores/siteData'
import { pieceInView } from '../stores/piecePageState'
import { place } from '../stores/placeState'
import { taskProgress } from '../utils/pieceLook'
import { hrefOf } from '../stores/placeState'
import { selectName } from '../stores/placeState'
import { showPaper } from '../stores/piecePageState'
import { siteFacts } from '../stores/siteData'
import { paperRowsInView } from '../stores/piecePageState'
import { storyRowsInView } from '../stores/piecePageState'
import { taskRowsInView } from '../stores/piecePageState'
import { timeText } from '../utils/times'
import { useKeys } from '../composables/useKeys'
import { useListKeys } from '../composables/useListKeys'

const sections = computed(() => {
  const progress = pieceInView.value ? taskProgress(pieceInView.value) : undefined
  return [
    {
      id: 'tasks',
      title: 'Tasks',
      count: progress ? `${progress.done} of ${progress.all}` : '0',
      keyAction: 'tasks' as const,
      rows: taskRowsInView.value,
      note: '',
      none: pieceInView.value ? noTasksWords(pieceInView.value) : '',
    },
    {
      id: 'story',
      title: 'Story',
      count: String(storyRowsInView.value.length),
      keyAction: 'story' as const,
      rows: storyRowsInView.value,
      note: 'events, commits and agents, newest first',
      none: 'Nothing has happened on this piece yet.',
    },
    {
      id: 'papers',
      title: 'Papers',
      count: String(paperRowsInView.value.length),
      keyAction: undefined,
      rows: paperRowsInView.value,
      note: 'design, plan and the files of its folder, the newest first',
      none: 'No paper yet.',
    },
  ]
})

function firstCellText(row: PieceRow): string {
  if (row.section === 'tasks') {
    return row.label
  }
  if (row.isNow) {
    return 'now'
  }
  return row.at ? timeText(nowMs.value, row.at, 'short') : ''
}

function lastCellText(row: PieceRow): string {
  if (row.section === 'tasks') {
    return row.at ? timeText(nowMs.value, row.at, 'short') : ''
  }
  return row.since ? shortAge(nowMs.value, row.since) : ''
}

function selectedRowName(): string | undefined {
  return selectedRow.value?.name
}

useListKeys({ moveBy, moveByGroup: moveBySection, copyName, selectedRowName })

useKeys('piece', {
  tasks: () => {
    return goToSection('tasks')
  },
  story: () => {
    return goToSection('story')
  },
  design: () => {
    return showPaper(pieceInView.value?.design)
  },
  plan: () => {
    return showPaper(pieceInView.value?.plan)
  },
  closePiece: openCloseForm,
})
</script>

<template>
  <div v-if="!siteFacts" class="row empty"><span class="meta">Loading.</span></div>
  <div v-else-if="isPieceMissing" class="col missing">
    <p class="h2">{{ place }} is not here.</p>
    <p class="ink2">
      The data holds no piece by that number: it was closed more than a week ago, or it was never opened.
    </p>
    <div>
      <a class="btn" :href="hrefOf('inbox')">Back to the Inbox <KeyCap scope="everywhere" action="goInbox" /></a>
    </div>
  </div>
  <template v-else-if="pieceInView">
    <template v-for="section in sections" :key="section.id">
      <div class="gh">
        {{ section.title }}<span class="mono">{{ section.count }}</span
        ><span class="grow"></span><span v-if="section.note" class="note">{{ section.note }}</span
        ><KeyCap v-if="section.keyAction" scope="piece" :action="section.keyAction" />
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
            :selected-row-name="selectedRowName"
            @select="selectName">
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
  </template>
</template>
