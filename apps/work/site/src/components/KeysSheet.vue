<script setup lang="ts">
import ConsoleDialog from './ConsoleDialog.vue'
import KeyCap from './KeyCap.vue'
import { KEY_ROWS } from '../utils/keyTable'
import type { KeyScope } from '../utils/keyTable'
import type { KeyTableRow } from '../utils/keyTable'
import { SHEET_COLUMNS } from '../utils/keyTable'
import { keyLabelsOf } from '../utils/keyLabels'

/**
 * The keys (`?`), drawn from the table of keys as the frame "The keys" groups them, in the console's dialog.
 */
const emit = defineEmits<{ close: [] }>()

function keyRowsOf(scope: KeyScope): KeyTableRow[] {
  return KEY_ROWS.filter((row) => {
    return row.scope === scope
  })
}
</script>

<template>
  <ConsoleDialog class="sheet" labelled-by="keys-title" @close="emit('close')">
    <div class="ph">
      <h2 id="keys-title" class="h1">The keys</h2>
      <span class="grow"></span>
      <button class="btn gh" type="button" @click="emit('close')">
        Close <KeyCap scope="overlay" action="close" />
      </button>
    </div>
    <div class="sheet-body">
      <p class="ink2 sheet-intro">
        The console lives on the keyboard; the mouse does the same through buttons that name their key.
        <KeyCap scope="everywhere" action="keys" /> shows this page over any view. A key that sends something to
        the server needs <span class="kbd">Ctrl</span>, or asks first: nothing is written by one stray letter.
      </p>
      <div class="sheet-cols">
        <div v-for="(column, index) in SHEET_COLUMNS" :key="index" class="col sheet-col">
          <template v-for="group in column" :key="group.scope">
            <section class="col sheet-group" :aria-labelledby="`keys-${group.scope}`">
              <h3 :id="`keys-${group.scope}`" class="lbl">{{ group.title }}</h3>
              <div class="card sheet-card">
                <table class="g kt">
                  <tbody>
                    <tr v-for="row in keyRowsOf(group.scope)" :key="row.words">
                      <td>
                        <template v-for="(label, at) in keyLabelsOf(row)" :key="at">
                          <span v-if="'kbd' in label" class="kbd">{{ label.kbd }}</span>
                          <template v-else>{{ label.text }}</template>
                          {{ ' ' }}
                        </template>
                      </td>
                      <td>{{ row.words }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-if="group.scope === 'answering'" class="meta">
                Three keys answer a question: <KeyCap scope="list" action="next" /> to it,
                <KeyCap scope="answering" action="choose" />, <KeyCap scope="answering" action="answer" />. The
                session hears of it with the owner's next chat message.
              </p>
            </section>
            <section v-if="group.scope === 'everywhere'" class="card col sheet-note">
              <p class="h2"><KeyCap scope="everywhere" action="reset" /> starts clean</p>
              <p class="ink2">
                Every view's filter and selection are cleared, any form is closed, and you land on the Inbox, top
                row selected. Nothing typed in a form is lost: an unsent answer stays as a draft on its question.
              </p>
            </section>
          </template>
        </div>
      </div>
    </div>
  </ConsoleDialog>
</template>
