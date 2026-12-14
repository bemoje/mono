<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import { ENFORCERS } from '../utils/lawForm'
import type { LawPaneForm } from '../stores/lawFormState'
import { SEVERITIES } from '../utils/lawForm'
import type { WriteRequest } from '../stores/writeState'
import { changedLawBody } from '../utils/lawForm'
import { closeLawForm } from '../stores/lawFormState'
import { computed } from 'vue'
import { discardLawForm } from '../stores/lawFormState'
import { dismissRefusal } from '../stores/writeState'
import { openSituationForm } from '../stores/lawFormState'
import { highestLawNumber } from '../../../src/laws/lawBook'
import { isAnyWriteUnderWay } from '../stores/writeState'
import { isListFocused } from '../utils/focusList'
import { isWriteUnderWay } from '../stores/writeState'
import { newLawBody } from '../utils/lawForm'
import { onMounted } from 'vue'
import { parseLawFieldsDraft } from '../utils/lawForm'
import { refusals } from '../stores/writeState'
import { sendLawWrite } from '../stores/lawFormState'
import { closeFormAndShowLaw } from '../stores/lawFormState'
import { siteFacts } from '../stores/siteData'
import { useFieldsDraft } from '../composables/useFieldsDraft'
import { useTemplateRef } from 'vue'

/**
 * Making a law, or changing one (also filled from a proposal): the law, the situations it holds in with why and the
 * check, the situations it does not hold in, its severity, what a breach breaks, who keeps it. Every field is kept in
 * the draft of the form as it is typed. Nothing is sent but by Ctrl Enter; what the server refuses is shown here.
 */
const props = defineProps<{ form: Extract<LawPaneForm, { kind: 'law' }> }>()

const fields = useFieldsDraft(props.form.key, props.form.start, parseLawFieldsDraft)
const lawTextarea = useTemplateRef<HTMLTextAreaElement>('lawTextarea')

const isChange = computed(() => {
  return props.form.number !== undefined
})

/** `Make LAW-6`, `Change LAW-4`: the form's title and what its button does. */
const doWords = computed(() => {
  return `${isChange.value ? 'Change' : 'Make'} ${props.form.label}`
})

const refusal = computed(() => {
  return refusals[props.form.key]
})

const isThisWriteUnderWay = computed(() => {
  return isWriteUnderWay(props.form.key)
})

const situations = computed(() => {
  return siteFacts.value?.situations ?? {}
})

/** What becomes of the law's number. */
const numberNote = computed(() => {
  const { from } = props.form
  if (from) {
    return `from ${from}, ${isChange.value ? 'the number and the date stay' : 'numbers are never reused'}`
  }
  return isChange.value ? 'its number and the date it was made stay' : 'numbers are never reused'
})

function hasSituation(name: string): boolean {
  return Object.hasOwn(situations.value, name.trim())
}

function addWhen(): void {
  fields.when.push({ when: '', reason: '', check: '' })
}

function addUnless(): void {
  fields.unless.push({ when: '', reason: '' })
}

/** The route and the body of the form's write. */
function lawWriteOf(number: number | undefined): WriteRequest {
  return number === undefined
    ? { path: '/api/laws/new', body: newLawBody(fields) }
    : { path: '/api/laws/change', body: changedLawBody(number, fields) }
}

/** Sends the form; a law made is shown by the number the server gave it, which another made meanwhile may change. */
async function sendLawForm(): Promise<void> {
  const { key, number, label } = props.form
  const book = await sendLawWrite({ key, label }, lawWriteOf(number))
  if (!book) {
    return
  }
  if (number === undefined) {
    const made = `LAW-${highestLawNumber(book.laws)}`
    closeFormAndShowLaw(made, `${made} made.`)
  } else {
    closeFormAndShowLaw(label, `${label} changed.`)
  }
}

/** A proposal's form, shown as the owner moves through the list, leaves the focus there. */
onMounted(() => {
  if (!props.form.from || !isListFocused()) {
    lawTextarea.value?.focus()
  }
})
</script>

<template>
  <FormFrame
    :title="doWords"
    :subtitle="numberNote"
    :send-label="doWords"
    :sending-label="isChange ? 'Changing' : 'Making'"
    :can-send="Boolean(fields.law.trim())"
    :is-sending="isThisWriteUnderWay"
    :refusal="refusal"
    @send="sendLawForm"
    @close="closeLawForm"
    @dismiss="dismissRefusal(form.key)"
    @discard="discardLawForm(form.key)">
    <label class="col">
      <span class="lab">The law, one sentence</span>
      <textarea
        ref="lawTextarea"
        v-model="fields.law"
        class="in ta"
        :readonly="isAnyWriteUnderWay"
        placeholder="What is never done, or always done"></textarea>
    </label>
    <div class="col tight">
      <span class="lab flat">When it holds</span>
      <div v-for="(one, index) in fields.when" :key="index" class="col tight item">
        <input
          v-model="one.when"
          class="in mono"
          list="law-situations"
          aria-label="Situation, in capitals"
          placeholder="SITUATION_IN_CAPITALS"
          autocomplete="off"
          spellcheck="false"
          :readonly="isAnyWriteUnderWay" />
        <span v-if="one.when.trim()" class="meta">
          <template v-if="hasSituation(one.when)">{{ situations[one.when.trim()]?.what }}</template>
          <template v-else>
            Not in the book yet.
            <button
              class="link"
              type="button"
              :disabled="isAnyWriteUnderWay"
              @click="openSituationForm(one.when.trim())">
              Describe it
            </button>
          </template>
        </span>
        <input
          v-model="one.reason"
          class="in"
          aria-label="Why it holds here"
          placeholder="Why it holds here"
          :readonly="isAnyWriteUnderWay" />
        <input
          v-model="one.check"
          class="in"
          aria-label="Check: what shows it still holds"
          placeholder="Check: what shows it still holds"
          :readonly="isAnyWriteUnderWay" />
        <button class="btn gh" type="button" :disabled="isAnyWriteUnderWay" @click="fields.when.splice(index, 1)">
          Remove this situation
        </button>
      </div>
      <div class="row wide">
        <button class="btn" type="button" :disabled="isAnyWriteUnderWay" @click="addWhen">
          Add a situation it holds in
        </button>
        <button class="btn gh" type="button" :disabled="isAnyWriteUnderWay" @click="openSituationForm('')">
          Describe a new situation
        </button>
      </div>
      <datalist id="law-situations">
        <option v-for="(_, name) in situations" :key="name" :value="name"></option>
      </datalist>
    </div>
    <div class="col tight">
      <span class="lab flat">Severity</span>
      <div class="sev" role="group" aria-label="Severity">
        <button
          v-for="one in SEVERITIES"
          :key="one.id"
          :class="['btn', { sel: fields.severity === one.id }]"
          type="button"
          :aria-pressed="fields.severity === one.id"
          :disabled="isAnyWriteUnderWay"
          @click="fields.severity = one.id">
          <b>{{ one.label }}</b><br /><span class="meta">{{ one.costs }}</span>
        </button>
      </div>
    </div>
    <label class="col">
      <span class="lab">If broken</span>
      <input
        v-model="fields.consequence"
        class="in"
        placeholder="What breaks, and where to mend it"
        :readonly="isAnyWriteUnderWay" />
    </label>
    <div class="row wide">
      <span class="lab flat">Kept by</span>
      <button
        v-for="one in ENFORCERS"
        :key="one.id"
        :class="['chip', { on: fields.by === one.id }]"
        type="button"
        :aria-pressed="fields.by === one.id"
        :disabled="isAnyWriteUnderWay"
        @click="fields.by = one.id">
        {{ one.label }}
      </button>
    </div>
    <input
      v-if="fields.by !== 'reader'"
      v-model="fields.through"
      class="in"
      aria-label="Through: the hook or the command"
      placeholder="Through: the hook or the command"
      :readonly="isAnyWriteUnderWay" />
    <div class="col tight">
      <span class="lab flat">Unless <span class="meta">optional</span></span>
      <div v-for="(one, index) in fields.unless" :key="index" class="col tight item">
        <input
          v-model="one.when"
          class="in mono"
          list="law-situations"
          aria-label="Situation it does not hold in, in capitals"
          placeholder="SITUATION_IN_CAPITALS"
          autocomplete="off"
          spellcheck="false"
          :readonly="isAnyWriteUnderWay" />
        <input
          v-model="one.reason"
          class="in"
          aria-label="Why, if you like"
          placeholder="Why, if you like"
          :readonly="isAnyWriteUnderWay" />
        <button
          class="btn gh"
          type="button"
          :disabled="isAnyWriteUnderWay"
          @click="fields.unless.splice(index, 1)">
          Remove this situation
        </button>
      </div>
      <div class="row">
        <button class="btn" type="button" :disabled="isAnyWriteUnderWay" @click="addUnless">
          Add a situation it does not hold in
        </button>
      </div>
    </div>
    <template #note>Unless: optional, below</template>
  </FormFrame>
</template>
