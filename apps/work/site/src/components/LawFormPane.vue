<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import { ENFORCERS } from '../utils/lawForm'
import type { LawFields } from '../utils/lawForm'
import type { LawPaneForm } from '../stores/lawFormState'
import { SEVERITIES } from '../utils/lawForm'
import { changedLawBody } from '../utils/lawForm'
import { closeLawForm } from '../stores/lawFormState'
import { computed } from 'vue'
import { openSituationForm } from '../stores/lawFormState'
import { drafts } from '../stores/draftState'
import { focusList } from '../utils/focusList'
import { newLawBody } from '../utils/lawForm'
import { onMounted } from 'vue'
import { reactive } from 'vue'
import { parseLawFieldsDraft } from '../utils/lawForm'
import { refusals } from '../stores/writeState'
import { sendLawWrite } from '../stores/lawFormState'
import { writeUnderWay } from '../stores/writeState'
import { closeFormAndShowLaw } from '../stores/lawFormState'
import { siteFacts } from '../stores/siteData'
import { useTemplateRef } from 'vue'
import { watch } from 'vue'

/**
 * Making a law, or changing one (also filled from a proposal): the law, the situations it holds in with why and the
 * check, the situations it does not hold in, its severity, what a breach breaks, who keeps it. Every field is kept in
 * the draft of the form as it is typed. Nothing is sent but by Ctrl Enter; what the server refuses is shown here.
 */
const props = defineProps<{ form: Extract<LawPaneForm, { kind: 'law' }> }>()

const startText = JSON.stringify(props.form.start)
const fields = reactive<LawFields>(parseLawFieldsDraft(drafts[props.form.key]) ?? JSON.parse(startText))
const first = useTemplateRef<HTMLTextAreaElement>('first')

const isChange = computed(() => {
  return props.form.number !== undefined
})

const refusal = computed(() => {
  return refusals[props.form.key]
})

const isBusy = computed(() => {
  return writeUnderWay.value?.name === props.form.key
})

const isLocked = computed(() => {
  return Boolean(writeUnderWay.value)
})

const situations = computed(() => {
  return siteFacts.value?.situations ?? {}
})

const note = computed(() => {
  const { from } = props.form
  if (from) {
    return `from ${from}, ${isChange.value ? 'the number and the date stay' : 'numbers are never reused'}`
  }
  return isChange.value ? 'its number and the date it was made stay' : 'numbers are never reused'
})

function hasSituation(name: string): boolean {
  return Object.hasOwn(situations.value, name.trim())
}

function discard(): void {
  delete drafts[props.form.key]
  delete refusals[props.form.key]
  closeLawForm()
  focusList()
}

function dismiss(): void {
  delete refusals[props.form.key]
}

function close(): void {
  closeLawForm()
  focusList()
}

async function submit(): Promise<void> {
  const { key, number, label } = props.form
  const [path, body, said] =
    number === undefined
      ? ['/api/laws/new', newLawBody(fields), `${label} made.`]
      : ['/api/laws/change', changedLawBody(number, fields), `${label} changed.`]
  if (await sendLawWrite({ key, label, said }, { path, body })) {
    closeFormAndShowLaw(label)
    focusList()
  }
}

watch(
  fields,
  () => {
    const text = JSON.stringify(fields)
    if (text === startText) {
      delete drafts[props.form.key]
    } else {
      drafts[props.form.key] = text
    }
  },
  { deep: true }
)

onMounted(() => {
  first.value?.focus()
})
</script>

<template>
  <FormFrame
    :title="`${isChange ? 'Change' : 'Make'} ${form.label}`"
    :note="note"
    :action="`${isChange ? 'Change' : 'Make'} ${form.label}`"
    :busy-word="isChange ? 'Changing' : 'Making'"
    :can-send="Boolean(fields.law.trim())"
    :is-busy="isBusy"
    :refusal="refusal"
    @send="submit"
    @close="close"
    @dismiss="dismiss"
    @discard="discard">
    <label class="col">
      <span class="lab">The law, one sentence</span>
      <textarea
        ref="first"
        v-model="fields.law"
        class="in ta"
        :readonly="isLocked"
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
          :readonly="isLocked" />
        <span v-if="one.when.trim()" class="meta">
          <template v-if="hasSituation(one.when)">{{ situations[one.when.trim()]?.what }}</template>
          <template v-else>
            Not in the book yet.
            <button class="link" type="button" :disabled="isLocked" @click="openSituationForm(one.when.trim())">
              Describe it
            </button>
          </template>
        </span>
        <input
          v-model="one.reason"
          class="in"
          aria-label="Why it holds here"
          placeholder="Why it holds here"
          :readonly="isLocked" />
        <input
          v-model="one.check"
          class="in"
          aria-label="Check: what shows it still holds"
          placeholder="Check: what shows it still holds"
          :readonly="isLocked" />
        <button class="btn gh" type="button" :disabled="isLocked" @click="fields.when.splice(index, 1)">
          Remove this situation
        </button>
      </div>
      <div class="row wide">
        <button
          class="btn"
          type="button"
          :disabled="isLocked"
          @click="fields.when.push({ when: '', reason: '', check: '' })">
          Add a situation it holds in
        </button>
        <button class="btn gh" type="button" :disabled="isLocked" @click="openSituationForm('')">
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
          :disabled="isLocked"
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
        :readonly="isLocked" />
    </label>
    <div class="row wide">
      <span class="lab flat">Kept by</span>
      <button
        v-for="one in ENFORCERS"
        :key="one.id"
        :class="['chip', { on: fields.by === one.id }]"
        type="button"
        :aria-pressed="fields.by === one.id"
        :disabled="isLocked"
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
      :readonly="isLocked" />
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
          :readonly="isLocked" />
        <input
          v-model="one.reason"
          class="in"
          aria-label="Why, if you like"
          placeholder="Why, if you like"
          :readonly="isLocked" />
        <button class="btn gh" type="button" :disabled="isLocked" @click="fields.unless.splice(index, 1)">
          Remove this situation
        </button>
      </div>
      <div class="row">
        <button
          class="btn"
          type="button"
          :disabled="isLocked"
          @click="fields.unless.push({ when: '', reason: '' })">
          Add a situation it does not hold in
        </button>
      </div>
    </div>
    <template #note>Unless: optional, below</template>
  </FormFrame>
</template>
