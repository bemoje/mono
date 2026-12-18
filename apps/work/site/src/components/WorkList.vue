<script setup lang="ts">
/** The list of a work or a task: a work's subtasks, the story, then the papers, rows of the shell's listbox. */
import KeyCap from './KeyCap.vue'
import ListRow from './ListRow.vue'
import type { WorkRow } from '../utils/workRows'
import { shortAge } from '../utils/times'
import { openCloseForm } from '../stores/workPageState'
import { computed } from 'vue'
import { copyName } from '../stores/workPageState'
import { selectedRow } from '../stores/workPageState'
import { goToSection } from '../stores/workPageState'
import { isWorkMissing } from '../stores/workPageState'
import { moveBy } from '../stores/workPageState'
import { moveBySection } from '../stores/workPageState'
import { noSubtasksWords } from '../utils/workRows'
import { nowMs } from '../stores/siteData'
import { workInView } from '../stores/workPageState'
import { designInView } from '../stores/workPageState'
import { specInView } from '../stores/workPageState'
import { planInView } from '../stores/workPageState'
import { place } from '../stores/placeState'
import { isTaskPlace } from '../utils/workNames'
import { subtaskProgress } from '../utils/workLook'
import { hrefOf } from '../stores/placeState'
import { selectName } from '../stores/placeState'
import { showPaper } from '../stores/workPageState'
import { siteFacts } from '../stores/siteData'
import { paperRowsInView } from '../stores/workPageState'
import { storyRowsInView } from '../stores/workPageState'
import { subtaskRowsInView } from '../stores/workPageState'
import { timeText } from '../utils/times'
import { useKeys } from '../composables/useKeys'
import { useListKeys } from '../composables/useListKeys'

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
      note: 'events, commits, gate passes and agents, newest first',
      none: `Nothing has happened on this ${item?.kind ?? 'work'} yet.`,
    },
    {
      id: 'papers',
      title: 'Papers',
      count: String(paperRowsInView.value.length),
      keyAction: undefined,
      rows: paperRowsInView.value,
      note:
        item?.kind === 'task'
          ? 'the files of its folder, gate logs among them, the newest first'
          : 'spec, design, plan and the files of its folder, gate logs among them, the newest first',
      none: 'No paper yet.',
    },
  ]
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

function selectedRowName(): string | undefined {
  return selectedRow.value?.name
}

useListKeys({ moveBy, moveByGroup: moveBySection, copyName, selectedRowName })

useKeys('work', {
  subtasks: () => {
    return goToSection('subtasks')
  },
  story: () => {
    return goToSection('story')
  },
  spec: () => {
    return showPaper(specInView.value)
  },
  design: () => {
    return showPaper(designInView.value)
  },
  plan: () => {
    return showPaper(planInView.value)
  },
  closeWork: openCloseForm,
})
</script>

<template>
  <div v-if="!siteFacts" class="row empty"><span class="meta">Loading.</span></div>
  <div v-else-if="isWorkMissing" class="col missing">
    <p class="h2">{{ place }} is not here.</p>
    <p class="ink2">
      The data holds no {{ isTaskPlace(place) ? 'task' : 'work' }} by that number: it was closed more than a week
      ago, or it was never opened.
    </p>
    <div>
      <a class="btn" :href="hrefOf('inbox')">Back to the Inbox <KeyCap scope="everywhere" action="goInbox" /></a>
    </div>
  </div>
  <template v-else-if="workInView">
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
