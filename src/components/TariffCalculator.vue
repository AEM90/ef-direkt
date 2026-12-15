<script setup>
import { computed, nextTick, ref } from 'vue'
import { calculatorUrls, partnerRevocationUrl } from '../content/links.js'

const energie = ref('')
const loaded = ref(false)
const src = computed(() => (energie.value ? calculatorUrls[energie.value] : ''))
const label = computed(() => (energie.value === 'gas' ? 'Gas' : 'Strom'))

async function choose(v) {
  if (energie.value !== v) loaded.value = false
  energie.value = v
  await nextTick()
  document.getElementById('rechner-frame')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}
</script>

<template>
  <div class="calc">
    <div class="field">
      <h3 id="calc-heading" class="lbl">Was möchten Sie berechnen?</h3>
      <div class="seg" role="radiogroup" aria-labelledby="calc-heading">
        <label><input id="calc-strom" type="radio" name="calc-energie" value="strom" :checked="energie === 'strom'" @change="choose('strom')" /><span>Strom</span></label>
        <label><input id="calc-gas" type="radio" name="calc-energie" value="gas" :checked="energie === 'gas'" @change="choose('gas')" /><span>Gas</span></label>
      </div>
      <p class="hint">Vergleichen Sie Tarife selbst und schließen Sie direkt online ab. Lieber persönlich beraten werden? Wechseln Sie oben zu „Persönliche Anfrage“.</p>
    </div>

    <div v-if="energie" class="frame-wrap">
      <p class="note">
        Der Tarifrechner wird von unserem Vertriebspartner bereitgestellt. Ihre Eingaben im Rechner gehen direkt an diesen
        (<a href="/datenschutz" target="_blank" rel="noopener">Datenschutz</a>).
      </p>
      <div class="frame" :class="{ loading: !loaded }">
        <iframe
          id="rechner-frame"
          :key="energie"
          :src="src"
          :title="`Tarifrechner ${label}`"
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
          @load="loaded = true"
        />
        <p v-if="!loaded" class="spinner" role="status">Tarifrechner {{ label }} wird geladen …</p>
      </div>
      <div class="below">
        <a :href="src" target="_blank" rel="noopener">Rechner wird nicht angezeigt? In neuem Fenster öffnen <span aria-hidden="true">↗</span></a>
        <a :href="partnerRevocationUrl" target="_blank" rel="noopener">Über den Rechner abgeschlossenen Vertrag widerrufen <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </div>
</template>

<style scoped>
.calc { display: grid; gap: 1.5rem; }
.field { display: grid; gap: .6rem; }
.lbl { font: 700 1.25rem/1.3 var(--font-display); color: var(--petrol-900); }
.hint, .note { color: var(--ink-soft); font-size: .93rem; max-width: 46rem; }
.seg { display: grid; grid-template-columns: 1fr 1fr; gap: .6rem; max-width: 30rem; }
.seg label { position: relative; cursor: pointer; }
.seg input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
.seg span { display: grid; place-items: center; min-height: 52px; border: 1.5px solid #b9b3a3; border-radius: 12px; font-weight: 700; background: #fff; transition: all .15s; }
.seg label:hover span { border-color: var(--petrol-700); }
.seg input:checked + span { background: var(--petrol-800); border-color: var(--petrol-800); color: #fff; box-shadow: inset 0 -3px 0 var(--gold); }
.seg input:focus-visible + span { outline: 3px solid var(--gold-strong); outline-offset: 3px; }
.frame-wrap { display: grid; gap: .9rem; scroll-margin-top: 100px; }
.frame { position: relative; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: var(--paper); }
iframe { display: block; width: 100%; height: clamp(900px, 160vh, 1600px); border: 0; background: #fff; scroll-margin-top: 100px; }
.frame.loading iframe { opacity: .3; }
.spinner { position: absolute; top: 2rem; left: 0; right: 0; text-align: center; font-weight: 600; color: var(--petrol-900); }
.below { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem 1.5rem; font-size: .9rem; }
</style>
