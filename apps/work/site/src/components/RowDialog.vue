<script setup lang="ts">
import RowSection from './RowSection.vue'
import { age } from '../utils/ages'
import { computed } from 'vue'
import { data } from '../stores/siteState'
import { fileUrl } from '../utils/links'
import { filesOf } from '../utils/liveValues'
import { filesSummary } from '../utils/liveValues'
import { filterFiles } from '../utils/rowSearch'
import { filterLines } from '../utils/rowSearch'
import { followTextLink } from '../utils/links'
import { now } from '../stores/siteState'
import { useCopy } from '../composables/useCopy'
import { view } from '../stores/viewState'
import { wordsOf } from '../utils/rowSearch'

const { copied, copy } = useCopy()

const row = computed(() => {
  return view.dialog
    ? data.value?.rows.find((one) => {
        return one.tab === view.tab && one.id === view.sel
      })
    : undefined
})
const dialog = computed(() => {
  return row.value?.dialogs?.find((one) => {
    return one.id === view.dialog
  })
})
const words = computed(() => {
  return wordsOf(view.df)
})
const folders = computed(() => {
  const own = dialog.value
  return own?.kind === 'files' ? filesOf(own, data.value?.live ?? {}, row.value?.atWork ?? []) : []
})
const shownFolders = computed(() => {
  return filterFiles(folders.value, words.value)
})
const groups = computed(() => {
  const own = dialog.value
  return own?.kind === 'lines'
    ? own.groups
        .map((group) => {
          return { label: group.label, lines: filterLines(group.lines, words.value) }
        })
        .filter((group) => {
          return group.lines.length > 0
        })
    : []
})
const paper = computed(() => {
  const own = dialog.value
  return own?.kind === 'paper' ? own.paper : undefined
})
const sum = computed(() => {
  const own = dialog.value
  return own?.kind === 'files' ? filesSummary(own.sum, folders.value) : (own?.sum ?? '')
})

function close(): void {
  view.dialog = ''
  view.df = ''
}
</script>

<template>
  <v-dialog :model-value="Boolean(dialog)" width="90vw" max-width="1200" @update:model-value="close">
    <v-card v-if="dialog && data" class="dlg">
      <div class="head">
        <b>{{ dialog.title }}</b>
        <span class="dim sum">{{ sum }}</span>
        <v-text-field
          v-model="view.df"
          class="filter"
          density="compact"
          variant="outlined"
          hide-details
          single-line
          clearable
          autofocus
          autocomplete="off"
          placeholder="Filter" />
        <v-btn size="small" variant="outlined" @click="close">Close (Esc)</v-btn>
      </div>
      <div class="content">
        <template v-if="paper">
          <div v-if="paper.path" class="bar">
            <span class="mono dim">{{ paper.path }}</span>
            <v-btn size="x-small" variant="outlined" @click="copy(paper.path)">{{
              copied === paper.path ? 'Copied' : 'Copy path'
            }}</v-btn>
            <a :href="fileUrl(data, paper.path)">open in VS Code</a>
          </div>
          <!-- eslint-disable-next-line vue/no-v-html -- made on the server from Markdown with raw HTML off -->
          <div class="paper" @click="followTextLink" v-html="paper.html" />
        </template>
        <template v-else-if="dialog.kind === 'files'">
          <div v-if="shownFolders.length === 0" class="dim">No file is known to be changed yet.</div>
          <template v-for="folder in shownFolders" :key="folder.folder">
            <div class="folder">
              {{ folder.folder }} <span>{{ folder.files.length }}</span>
            </div>
            <div v-for="file in folder.files" :key="file.path" class="file">
              <span :class="file.state === 'added' ? 'plus' : file.state === 'deleted' ? 'minus' : ''">{{
                file.state
              }}</span>
              <span>
                <a
                  :href="fileUrl(data, (file.worktree ? `${file.worktree}/` : '') + file.path)"
                  :title="`${file.path}: opens in VS Code`"
                  >{{ file.name }}</a
                >
              </span>
              <span>
                <template v-if="file.plus !== undefined">
                  <span class="plus">+{{ file.plus }}</span> <span class="minus">-{{ file.minus }}</span>
                </template>
              </span>
              <span class="dim">{{ file.committed ? 'committed' : 'not committed' }}</span>
              <span class="dim right">{{ file.at ? age(now, file.at) : '' }}</span>
            </div>
          </template>
        </template>
        <template v-else-if="row">
          <RowSection
            v-for="(group, index) in groups"
            :key="index"
            :section="{
              label: group.label ? `${group.label} ${group.lines.length}` : undefined,
              lines: group.lines,
            }"
            :row="row"
            :section-key="`${row.tab}/${row.id}/dialog-${index}`" />
        </template>
      </div>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.dlg {
  display: flex;
  flex-direction: column;
  flex: none;
  height: 85vh;
  overflow: hidden;
  font-size: 13px;
  line-height: 1.4;
}

.head {
  display: flex;
  flex: none;
  gap: 12px;
  align-items: center;
  min-height: 46px;
  padding: 0 14px;
  background: rgba(var(--v-theme-on-surface), 0.04);
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.head b {
  font-size: 14px;
  white-space: nowrap;
}

.sum {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.filter {
  flex: 1 1 260px;
  min-width: 0;
}

.content {
  flex: 1 1 auto;
  padding: 8px 14px 16px;
  overflow: auto;
}

.bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-bottom: 8px;
}

.paper {
  max-width: 900px;
  font-size: 13.5px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.paper :deep(h1),
.paper :deep(h2),
.paper :deep(h3),
.paper :deep(h4) {
  margin: 12px 0 6px;
  line-height: 1.25;
}

.paper :deep(h1) {
  font-size: 17px;
}

.paper :deep(h2) {
  font-size: 15px;
}

.paper :deep(h3),
.paper :deep(h4) {
  font-size: 13.5px;
}

.paper :deep(p),
.paper :deep(ul),
.paper :deep(ol) {
  margin: 6px 0;
}

.paper :deep(ul),
.paper :deep(ol) {
  padding-left: 22px;
}

.paper :deep(pre) {
  padding: 8px 10px;
  overflow-x: auto;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 12px;
  white-space: pre-wrap;
  background: rgba(var(--v-theme-on-surface), 0.06);
  border-radius: 4px;
}

.paper :deep(pre code) {
  padding: 0;
  background: none;
}

.paper :deep(table) {
  border-collapse: collapse;
}

.paper :deep(th),
.paper :deep(td) {
  padding: 3px 8px;
  text-align: left;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.paper :deep(blockquote) {
  padding-left: 10px;
  margin: 6px 0;
  border-left: 3px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.folder {
  padding: 10px 0 2px;
  font-size: 11.5px;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.folder span {
  font-weight: 400;
}

.file {
  display: grid;
  grid-template-columns: 70px minmax(0, 1fr) 90px 120px 80px;
  column-gap: 12px;
  align-items: center;
  min-height: 24px;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.06);
}

.file > * {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.right {
  text-align: right;
}
</style>
