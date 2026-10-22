<script setup>
import { ref } from 'vue'
import { ALLOWED_EXT, MAX_FILES, MAX_TOTAL_BYTES, formatBytes } from '../lib/validation.js'

const files = defineModel({ type: Array, default: () => [] })
defineProps({ error: String })
const input = ref(null)
const dragging = ref(false)

function add(list) {
  const next = [...files.value]
  for (const f of list) if (!next.some((x) => x.name === f.name && x.size === f.size)) next.push(f)
  files.value = next
}
function onPick(e) {
  add(e.target.files)
  e.target.value = ''
}
function onDrop(e) {
  dragging.value = false
  add(e.dataTransfer.files)
}
const remove = (i) => (files.value = files.value.filter((_, idx) => idx !== i))
const total = () => files.value.reduce((s, f) => s + f.size, 0)
</script>

<template>
  <div class="upload" :class="{ drag: dragging, 'has-error': error }">
    <p id="upload-label" class="upload-title">Abrechnungen &amp; Dokumente <span class="opt">(optional)</span></p>
    <p id="upload-hint" class="hint">
      Z. B. Ihre letzte Jahresabrechnung. PDF, JPG oder PNG, bis {{ MAX_FILES }} Dateien und zusammen max. {{ formatBytes(MAX_TOTAL_BYTES) }}.
    </p>
    <div
      class="drop"
      @dragover.prevent="dragging = true"
      @dragleave="dragging = false"
      @drop.prevent="onDrop"
    >
      <input
        id="dateien"
        ref="input"
        class="sr-only"
        type="file"
        multiple
        :accept="ALLOWED_EXT.map((e) => '.' + e).join(',')"
        aria-describedby="upload-hint upload-status"
        @change="onPick"
      />
      <label for="dateien" class="btn btn-ghost pick">Dateien auswählen</label>
      <span class="drop-text">oder hierher ziehen</span>
    </div>
    <ul v-if="files.length" class="list" aria-label="Ausgewählte Dateien">
      <li v-for="(f, i) in files" :key="f.name + f.size">
        <span class="name">{{ f.name }}</span>
        <span class="size">{{ formatBytes(f.size) }}</span>
        <button type="button" class="rm" :aria-label="`${f.name} entfernen`" @click="remove(i)">×</button>
      </li>
    </ul>
    <p id="upload-status" class="hint" aria-live="polite">{{ files.length ? `${files.length} Datei(en), ${formatBytes(total())}` : '' }}</p>
    <p v-if="error" class="uerr" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.upload { display: grid; gap: .5rem; }
.upload-title { font-weight: 700; font-size: .975rem; color: var(--petrol-900); }
.opt { font-weight: 500; color: var(--ink-soft); }
.hint { font-size: .9rem; color: var(--ink-soft); }
.drop { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem 1rem; padding: 1.1rem; border: 2px dashed #b9b3a3; border-radius: 12px; background: #fff; transition: border-color .15s, background .15s; }
.drag .drop { border-color: var(--green); background: #f1f7ec; }
.has-error .drop { border-color: var(--danger); }
.pick { min-height: 44px; padding: .6rem 1.2rem; }
.input:focus-visible + .pick { outline: 3px solid var(--gold-strong); }
.sr-only:focus-visible + .pick { outline: 3px solid var(--gold-strong); outline-offset: 3px; }
.drop-text { color: var(--ink-soft); font-size: .95rem; }
.list { list-style: none; margin: 0; padding: 0; display: grid; gap: .4rem; }
.list li { display: flex; align-items: center; gap: .75rem; background: #fff; border: 1px solid var(--line); border-radius: 10px; padding: .45rem .5rem .45rem .9rem; }
.name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .95rem; }
.size { color: var(--ink-soft); font-size: .85rem; white-space: nowrap; }
.rm { width: 36px; height: 36px; border-radius: 50%; border: 0; background: var(--paper-2); font-size: 1.3rem; line-height: 1; cursor: pointer; color: var(--petrol-900); }
.rm:hover { background: var(--danger-bg); color: var(--danger); }
.uerr { color: var(--danger); font-weight: 600; font-size: .9rem; }
</style>
