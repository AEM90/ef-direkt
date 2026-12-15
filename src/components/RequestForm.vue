<script setup>
import { nextTick, onMounted, reactive, ref, computed, watch } from 'vue'
import FormField from './FormField.vue'
import FileUpload from './FileUpload.vue'
import TariffCalculator from './TariffCalculator.vue'
import { validateContact, validateSupply, validateFiles } from '../lib/validation.js'

const initial = () => ({
  energieart: '', vorversorger: '', tarif: '', verbrauch: '',
  name: '', strasse: '', plz: '', ort: '',
  kontaktart: '', telefon: '', email: '', whatsapp: '',
  weitereTelefon: '', weitereEmail: '', nachricht: '',
  agb: false, datenschutz: false, website: '',
})
const form = reactive(initial())
const files = ref([])
const errors = reactive({})
const step = ref(1)
const status = ref('idle') // idle | sending | success | error
const serverMessage = ref('')
const startedAt = ref(Date.now())
const summary = ref(null)
const showHelp = ref(false)

// Tabs: persönliche Anfrage | selbst berechnen (#selbst-berechnen öffnet direkt den Rechner)
const tabs = [
  { id: 'persoenlich', label: 'Persönliche Anfrage' },
  { id: 'rechner', label: 'Selbst berechnen' },
]
const mode = ref(window.location.hash === '#selbst-berechnen' ? 'rechner' : 'persoenlich')
async function selectTab(id, focus = false) {
  mode.value = id
  if (focus) {
    await nextTick()
    document.getElementById(`tab-${id}`)?.focus()
  }
}
function onTabKey(e) {
  const i = tabs.findIndex((t) => t.id === mode.value)
  const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }
  if (!(e.key in map)) return
  e.preventDefault()
  selectTab(tabs[(map[e.key] + tabs.length) % tabs.length].id, true)
}

const steps = [
  { n: 1, label: 'Aktuelle Versorgung' },
  { n: 2, label: 'Kontaktdaten' },
]
const progress = computed(() => (step.value === 1 ? 50 : 100))
const labels = {
  energieart: 'Energieart', vorversorger: 'Vorversorger', verbrauch: 'Jahresverbrauch', name: 'Name', strasse: 'Straße und Hausnummer',
  plz: 'Postleitzahl', ort: 'Ort', kontaktart: 'Bevorzugter Kontakt', telefon: 'Telefonnummer', email: 'E-Mail-Adresse',
  whatsapp: 'WhatsApp-Nummer', weitereTelefon: 'Weitere Telefonnummer', weitereEmail: 'Weitere E-Mail', dateien: 'Datei-Upload',
  agb: 'AGB', datenschutz: 'Datenschutz',
}
const errorList = computed(() => Object.entries(errors).map(([k, v]) => ({ key: k, msg: v })))

function setErrors(e) {
  for (const k of Object.keys(errors)) delete errors[k]
  Object.assign(errors, e)
}
const clearError = (k) => delete errors[k]
watch(files, (f) => {
  const msg = validateFiles(f)
  if (msg) errors.dateien = msg
  else delete errors.dateien
})

async function focusFirstError() {
  await nextTick()
  summary.value?.focus()
}
async function toStep(n) {
  step.value = n
  await nextTick()
  document.getElementById(`step-heading-${n}`)?.focus()
  document.getElementById('anfrage')?.scrollIntoView({ block: 'start' })
}
async function next() {
  const e = validateSupply(form)
  setErrors(e)
  if (Object.keys(e).length) return focusFirstError()
  toStep(2)
}
function focusField(key) {
  const id = { energieart: 'energieart-strom', kontaktart: 'kontakt-telefon', dateien: 'dateien', agb: 'agb', datenschutz: 'datenschutz' }[key] || key
  document.getElementById(id)?.focus()
}

function useHelpValue(v) {
  form.verbrauch = String(v)
  clearError('verbrauch')
}

async function submit() {
  const e = { ...validateContact(form, files.value) }
  setErrors(e)
  if (Object.keys(e).length) return focusFirstError()
  status.value = 'sending'
  serverMessage.value = ''
  const fd = new FormData()
  for (const [k, v] of Object.entries(form)) fd.append(k, typeof v === 'boolean' ? String(v) : v)
  fd.append('startedAt', String(startedAt.value))
  files.value.forEach((f) => fd.append('dateien', f, f.name))
  try {
    const res = await fetch('/api/anfrage', { method: 'POST', body: fd })
    const body = await res.json().catch(() => ({}))
    if (res.ok && body.ok) {
      status.value = 'success'
      serverMessage.value = body.message
      Object.assign(form, initial())
      files.value = []
      setErrors({})
      await nextTick()
      document.getElementById('anfrage')?.scrollIntoView({ block: 'start' })
      return
    }
    status.value = 'error'
    serverMessage.value = body.message || 'Die Anfrage konnte nicht übermittelt werden. Bitte versuchen Sie es erneut.'
    if (body.fields && typeof body.fields === 'object') {
      const fe = { ...body.fields }
      if (fe.dateien === true) fe.dateien = body.message
      setErrors(fe)
      if (Object.keys(fe).some((k) => ['energieart', 'vorversorger', 'verbrauch'].includes(k))) step.value = 1
    }
    await nextTick()
    summary.value?.focus()
  } catch {
    status.value = 'error'
    serverMessage.value = 'Keine Verbindung zum Server. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut. Ihre Eingaben bleiben erhalten.'
    await nextTick()
    summary.value?.focus()
  }
}
function reset() {
  status.value = 'idle'
  step.value = 1
  startedAt.value = Date.now()
}
onMounted(() => (startedAt.value = Date.now()))
</script>

<template>
  <section id="anfrage" class="request" :class="{ wide: mode === 'rechner' }" aria-labelledby="anfrage-title">
    <div class="wrap">
      <div class="intro">
        <template v-if="mode === 'persoenlich'">
          <p class="eyebrow">Unverbindliche Anfrage</p>
          <h2 id="anfrage-title">Ihre Daten in zwei Schritten</h2>
          <p class="lead">Nennen Sie uns Ihre aktuelle Versorgung und wie wir Sie erreichen. Wir prüfen Ihre Angaben und melden uns auf dem Weg, den Sie bevorzugen.</p>
        </template>
        <template v-else>
          <p class="eyebrow">Online-Tarifrechner</p>
          <h2 id="anfrage-title">Tarife selbst berechnen</h2>
          <p class="lead">Wählen Sie Strom oder Gas, vergleichen Sie die Tarife für Ihre Postleitzahl und schließen Sie bei Bedarf direkt online ab.</p>
        </template>
      </div>

      <div class="card">
        <div class="tabs" role="tablist" aria-label="Art der Anfrage">
          <button
            v-for="t in tabs"
            :id="`tab-${t.id}`"
            :key="t.id"
            type="button"
            role="tab"
            :aria-selected="mode === t.id"
            :aria-controls="`panel-${t.id}`"
            :tabindex="mode === t.id ? 0 : -1"
            @click="selectTab(t.id)"
            @keydown="onTabKey"
          >{{ t.label }}</button>
        </div>

        <div v-show="mode === 'rechner'" id="panel-rechner" role="tabpanel" aria-labelledby="tab-rechner">
          <TariffCalculator />
        </div>

        <div v-show="mode === 'persoenlich'" id="panel-persoenlich" role="tabpanel" aria-labelledby="tab-persoenlich">
        <!-- Erfolg -->
        <div v-if="status === 'success'" class="success" role="status" tabindex="-1">
          <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27" fill="#e6f1df" stroke="#3f8a2f" stroke-width="2"/><path d="M16 29l8 8 16-18" fill="none" stroke="#2d6a22" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <h3>Anfrage gesendet</h3>
          <p>{{ serverMessage }}</p>
          <button type="button" class="btn btn-ghost" @click="reset">Weitere Anfrage stellen</button>
        </div>

        <form v-else novalidate autocomplete="on" @submit.prevent="step === 1 ? next() : submit()">
          <!-- Fortschritt -->
          <ol class="progress" aria-label="Fortschritt">
            <li v-for="s in steps" :key="s.n" :class="{ active: step === s.n, done: step > s.n }" :aria-current="step === s.n ? 'step' : undefined">
              <span class="dot">{{ step > s.n ? '✓' : s.n }}</span>
              <span class="plabel"><span class="sr-only">Schritt </span>{{ s.label }}</span>
            </li>
          </ol>
          <div class="bar" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100" :aria-label="`Schritt ${step} von 2`"><span :style="{ width: progress + '%' }" /></div>

          <!-- Fehlerübersicht -->
          <div v-if="errorList.length || status === 'error'" ref="summary" class="summary" role="alert" tabindex="-1">
            <strong>{{ status === 'error' && serverMessage ? serverMessage : 'Bitte prüfen Sie Ihre Eingaben:' }}</strong>
            <ul v-if="errorList.length && !(status === 'error' && serverMessage && errorList.length === 1 && errors.dateien === serverMessage)">
              <li v-for="e in errorList" :key="e.key"><a href="#" @click.prevent="focusField(e.key)">{{ labels[e.key] || e.key }}: {{ e.msg }}</a></li>
            </ul>
          </div>

          <!-- Schritt 1 -->
          <fieldset v-show="step === 1" class="step" :disabled="status === 'sending'">
            <legend><h3 id="step-heading-1" tabindex="-1">1. Aktuelle Versorgung</h3></legend>

            <div class="field" :class="{ 'has-error': errors.energieart }">
              <span id="energieart-label" class="lbl">Um welche Energie geht es?</span>
              <div class="seg" role="radiogroup" aria-labelledby="energieart-label" :aria-describedby="errors.energieart ? 'energieart-err' : undefined">
                <label><input id="energieart-strom" v-model="form.energieart" type="radio" name="energieart" value="strom" @change="clearError('energieart')" /><span>Strom</span></label>
                <label><input id="energieart-gas" v-model="form.energieart" type="radio" name="energieart" value="gas" @change="clearError('energieart')" /><span>Gas</span></label>
              </div>
              <p v-if="errors.energieart" id="energieart-err" class="err" role="alert">{{ errors.energieart }}</p>
            </div>

            <div class="grid2">
              <FormField id="vorversorger" label="Bisheriger Versorger" :error="errors.vorversorger" v-slot="{ describedby, invalid }">
                <input id="vorversorger" v-model="form.vorversorger" class="input" name="vorversorger" type="text" maxlength="120" autocomplete="off" required placeholder="z. B. Stadtwerke Musterstadt" :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('vorversorger')" />
              </FormField>
              <FormField id="tarif" label="Tarifbezeichnung" optional hint="Steht auf Ihrer Rechnung oder im Vertrag." v-slot="{ describedby }">
                <input id="tarif" v-model="form.tarif" class="input" name="tarif" type="text" maxlength="120" autocomplete="off" :aria-describedby="describedby" />
              </FormField>
            </div>

            <FormField id="verbrauch" label="Jahresverbrauch" hint="Den Wert finden Sie auf Ihrer letzten Jahresabrechnung." :error="errors.verbrauch" v-slot="{ describedby, invalid }">
              <div class="input-affix">
                <input id="verbrauch" v-model="form.verbrauch" class="input" name="verbrauch" type="text" inputmode="numeric" autocomplete="off" required placeholder="z. B. 3500" :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('verbrauch')" />
                <span aria-hidden="true">kWh</span>
              </div>
            </FormField>

            <div class="help">
              <button type="button" class="help-toggle" :aria-expanded="showHelp" aria-controls="kwh-help" @click="showHelp = !showHelp">
                Ich kenne meinen Verbrauch nicht – so schätzen Sie ihn
                <span aria-hidden="true">{{ showHelp ? '–' : '+' }}</span>
              </button>
              <div v-show="showHelp" id="kwh-help" class="help-body">
                <ol>
                  <li><strong>Jahresabrechnung:</strong> Suchen Sie die Angabe „Verbrauch“ oder „Jahresverbrauch“ in kWh.</li>
                  <li><strong>Zählerstände:</strong> Lesen Sie den Zähler heute ab und ziehen Sie den Stand vom Vorjahr ab. Bei Gas rechnen Sie m³ mit dem Umrechnungsfaktor aus Ihrer Abrechnung in kWh um.</li>
                  <li><strong>Grobe Näherung:</strong> Monatlicher Abschlag × 12 ÷ Arbeitspreis (in €/kWh). Der Grundpreis ist dabei nicht herausgerechnet, das Ergebnis fällt daher etwas zu hoch aus.</li>
                </ol>
                <p>Ein ungefährer Wert genügt. Wir gleichen ihn mit Ihren Unterlagen ab.</p>
              </div>
            </div>

            <div class="actions">
              <span />
              <button type="submit" class="btn btn-dark">Weiter zu den Kontaktdaten <span aria-hidden="true">→</span></button>
            </div>
          </fieldset>

          <!-- Schritt 2 -->
          <fieldset v-show="step === 2" class="step" :disabled="status === 'sending'">
            <legend><h3 id="step-heading-2" tabindex="-1">2. Kontaktdaten</h3></legend>

            <FormField id="name" label="Vor- und Nachname" :error="errors.name" v-slot="{ describedby, invalid }">
              <input id="name" v-model="form.name" class="input" name="name" type="text" maxlength="120" autocomplete="name" required :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('name')" />
            </FormField>

            <FormField id="strasse" label="Straße und Hausnummer" :error="errors.strasse" v-slot="{ describedby, invalid }">
              <input id="strasse" v-model="form.strasse" class="input" name="strasse" type="text" maxlength="120" autocomplete="street-address" required :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('strasse')" />
            </FormField>
            <div class="grid-plz">
              <FormField id="plz" label="PLZ" :error="errors.plz" v-slot="{ describedby, invalid }">
                <input id="plz" v-model="form.plz" class="input" name="plz" type="text" inputmode="numeric" maxlength="5" autocomplete="postal-code" required :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('plz')" />
              </FormField>
              <FormField id="ort" label="Ort" :error="errors.ort" v-slot="{ describedby, invalid }">
                <input id="ort" v-model="form.ort" class="input" name="ort" type="text" maxlength="80" autocomplete="address-level2" required :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('ort')" />
              </FormField>
            </div>

            <div class="field" :class="{ 'has-error': errors.kontaktart }">
              <span id="kontakt-label" class="lbl">Wie sollen wir Sie bevorzugt erreichen?</span>
              <div class="seg three" role="radiogroup" aria-labelledby="kontakt-label" :aria-describedby="errors.kontaktart ? 'kontakt-err' : undefined">
                <label><input id="kontakt-telefon" v-model="form.kontaktart" type="radio" name="kontaktart" value="telefon" @change="clearError('kontaktart')" /><span>Telefon</span></label>
                <label><input id="kontakt-email" v-model="form.kontaktart" type="radio" name="kontaktart" value="email" @change="clearError('kontaktart')" /><span>E-Mail</span></label>
                <label><input id="kontakt-whatsapp" v-model="form.kontaktart" type="radio" name="kontaktart" value="whatsapp" @change="clearError('kontaktart')" /><span>WhatsApp</span></label>
              </div>
              <p v-if="errors.kontaktart" id="kontakt-err" class="err" role="alert">{{ errors.kontaktart }}</p>
            </div>

            <Transition name="reveal">
              <div v-if="form.kontaktart" :key="form.kontaktart" class="reveal" aria-live="polite">
                <FormField v-if="form.kontaktart === 'telefon'" id="telefon" label="Ihre Telefonnummer" :error="errors.telefon" v-slot="{ describedby, invalid }">
                  <input id="telefon" v-model="form.telefon" class="input" name="telefon" type="tel" maxlength="30" autocomplete="tel" placeholder="z. B. 0171 1234567" :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('telefon')" />
                </FormField>
                <FormField v-else-if="form.kontaktart === 'email'" id="email" label="Ihre E-Mail-Adresse" :error="errors.email" v-slot="{ describedby, invalid }">
                  <input id="email" v-model="form.email" class="input" name="email" type="email" maxlength="160" autocomplete="email" placeholder="name@beispiel.de" :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('email')" />
                </FormField>
                <FormField v-else id="whatsapp" label="Ihre WhatsApp-Nummer" hint="Die Nummer, unter der Sie bei WhatsApp erreichbar sind." :error="errors.whatsapp" v-slot="{ describedby, invalid }">
                  <input id="whatsapp" v-model="form.whatsapp" class="input" name="whatsapp" type="tel" maxlength="30" autocomplete="tel" placeholder="z. B. 0171 1234567" :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('whatsapp')" />
                </FormField>
              </div>
            </Transition>

            <details class="more">
              <summary>Weitere Kontaktdaten angeben <span class="opt">(optional)</span></summary>
              <div class="grid2">
                <FormField id="weitereTelefon" label="Weitere Telefonnummer" optional :error="errors.weitereTelefon" v-slot="{ describedby, invalid }">
                  <input id="weitereTelefon" v-model="form.weitereTelefon" class="input" type="tel" maxlength="30" autocomplete="off" :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('weitereTelefon')" />
                </FormField>
                <FormField id="weitereEmail" label="Weitere E-Mail-Adresse" optional :error="errors.weitereEmail" v-slot="{ describedby, invalid }">
                  <input id="weitereEmail" v-model="form.weitereEmail" class="input" type="email" maxlength="160" autocomplete="off" :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('weitereEmail')" />
                </FormField>
              </div>
              <FormField id="nachricht" label="Nachricht an uns" optional v-slot="{ describedby }">
                <textarea id="nachricht" v-model="form.nachricht" class="input" maxlength="2000" rows="3" :aria-describedby="describedby" />
              </FormField>
            </details>

            <FileUpload v-model="files" :error="errors.dateien" />

            <!-- Honeypot: für Menschen unsichtbar -->
            <div class="hp" aria-hidden="true">
              <label>Bitte leer lassen <input v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" /></label>
            </div>

            <div class="consents">
              <div class="check" :class="{ 'has-error': errors.agb }">
                <input id="agb" v-model="form.agb" type="checkbox" :aria-invalid="!!errors.agb" :aria-describedby="errors.agb ? 'agb-err' : undefined" @change="clearError('agb')" />
                <label for="agb">Ich habe die <a href="/agb" target="_blank" rel="noopener">Allgemeinen Geschäftsbedingungen</a> gelesen und stimme ihnen zu. <span class="req">Pflichtfeld</span></label>
                <p v-if="errors.agb" id="agb-err" class="err" role="alert">{{ errors.agb }}</p>
              </div>
              <div class="check" :class="{ 'has-error': errors.datenschutz }">
                <input id="datenschutz" v-model="form.datenschutz" type="checkbox" :aria-invalid="!!errors.datenschutz" :aria-describedby="errors.datenschutz ? 'ds-err' : undefined" @change="clearError('datenschutz')" />
                <label for="datenschutz">Ich habe die <a href="/datenschutz" target="_blank" rel="noopener">Datenschutzerklärung</a> zur Kenntnis genommen. Ich bin damit einverstanden, dass meine Angaben und hochgeladenen Dokumente zur Bearbeitung meiner Anfrage verarbeitet und über meinen gewählten Kontaktweg (bei WhatsApp über den Dienst WhatsApp) beantwortet werden. Ich kann diese Einwilligung jederzeit mit Wirkung für die Zukunft widerrufen. <span class="req">Pflichtfeld</span></label>
                <p v-if="errors.datenschutz" id="ds-err" class="err" role="alert">{{ errors.datenschutz }}</p>
              </div>
            </div>

            <div class="actions">
              <button type="button" class="btn btn-ghost" @click="toStep(1)"><span aria-hidden="true">←</span> Zurück</button>
              <button type="submit" class="btn btn-gold" :disabled="status === 'sending'">
                {{ status === 'sending' ? 'Wird gesendet …' : 'Anfrage kostenlos absenden' }}
              </button>
            </div>
            <p class="note">Die Anfrage ist unverbindlich. Wir geben Ihre Daten nicht an Dritte weiter, außer dies ist zur Bearbeitung Ihrer Anfrage erforderlich.</p>
          </fieldset>
        </form>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.request { padding: clamp(4rem, 9vw, 7rem) 0; background: var(--paper); }
.wrap { display: grid; gap: 2.5rem; grid-template-columns: minmax(0, 1fr); }
@media (min-width: 960px) { .wrap { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 4rem; align-items: start; } .intro { position: sticky; top: 110px; } }
.intro { display: grid; gap: 1rem; }
.intro h2 { font-size: clamp(2rem, 4vw, 2.9rem); }
.lead { color: var(--ink-soft); font-size: 1.1rem; max-width: 34rem; }
.request.wide .wrap { grid-template-columns: minmax(0, 1fr); gap: 2rem; }
.request.wide .intro { position: static; max-width: 46rem; }
.tabs { display: grid; grid-template-columns: 1fr 1fr; gap: .35rem; padding: .35rem; margin-bottom: 1.75rem; background: var(--paper-2); border-radius: 14px; }
.tabs button { min-height: 48px; border: 0; border-radius: 10px; background: transparent; font: 700 1rem var(--font-body); color: var(--ink-soft); cursor: pointer; transition: background .15s, color .15s; }
.tabs button:hover { color: var(--petrol-900); }
.tabs button[aria-selected='true'] { background: #fff; color: var(--petrol-900); box-shadow: 0 1px 3px rgb(11 47 55 / .14), inset 0 -3px 0 var(--gold); }
.tabs button:focus-visible { outline: 3px solid var(--gold-strong); outline-offset: 2px; }
.request.wide .tabs { max-width: 34rem; }
.card { background: #fff; border-radius: 22px; box-shadow: var(--shadow); padding: clamp(1.25rem, 4vw, 2.5rem); border: 1px solid var(--line); }
fieldset { border: 0; padding: 0; margin: 0; min-width: 0; display: grid; gap: 1.4rem; }
legend { padding: 0; margin-bottom: 1.4rem; float: left; width: 100%; }
legend + * { clear: both; }
legend h3 { font-size: 1.5rem; outline-offset: 6px; }
.progress { list-style: none; display: flex; gap: 1.5rem; padding: 0; margin: 0 0 .75rem; flex-wrap: wrap; }
.progress li { display: flex; align-items: center; gap: .6rem; color: var(--ink-soft); font-weight: 600; font-size: .95rem; }
.dot { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: 50%; border: 2px solid #b9b3a3; font-size: .9rem; transition: all .25s; }
.progress .active { color: var(--petrol-900); }
.progress .active .dot { background: var(--petrol-800); border-color: var(--petrol-800); color: #fff; }
.progress .done .dot { background: var(--green); border-color: var(--green); color: #fff; }
.bar { height: 6px; background: var(--paper-2); border-radius: 99px; overflow: hidden; margin-bottom: 1.75rem; }
.bar span { display: block; height: 100%; background: linear-gradient(90deg, var(--green), var(--gold)); border-radius: 99px; transition: width .45s cubic-bezier(.2,.7,.2,1); }
.summary { background: var(--danger-bg); border: 1.5px solid var(--danger); color: #6e1810; border-radius: 12px; padding: 1rem 1.2rem; margin-bottom: 1.5rem; font-size: .95rem; }
.summary ul { margin: .5rem 0 0; padding-left: 1.2rem; }
.summary a { color: #6e1810; }
.grid2 { display: grid; gap: 1.4rem; grid-template-columns: minmax(0, 1fr); }
@media (min-width: 620px) { .grid2 { grid-template-columns: 1fr 1fr; } }
.grid-plz { display: grid; gap: 1.4rem; grid-template-columns: 120px minmax(0, 1fr); }
.lbl { font-weight: 700; font-size: .975rem; color: var(--petrol-900); }
.field { display: grid; gap: .5rem; }
.err { color: var(--danger); font-size: .9rem; font-weight: 600; }
.seg { display: grid; grid-template-columns: 1fr 1fr; gap: .6rem; }
.seg.three { grid-template-columns: repeat(3, 1fr); }
.seg label { position: relative; cursor: pointer; }
.seg input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
.seg span { display: grid; place-items: center; min-height: 52px; border: 1.5px solid #b9b3a3; border-radius: 12px; font-weight: 700; background: #fff; transition: all .15s; padding: .4rem; text-align: center; }
.seg label:hover span { border-color: var(--petrol-700); }
.seg input:checked + span { background: var(--petrol-800); border-color: var(--petrol-800); color: #fff; box-shadow: inset 0 -3px 0 var(--gold); }
.seg input:focus-visible + span { outline: 3px solid var(--gold-strong); outline-offset: 3px; }
.has-error .seg span { border-color: var(--danger); }
.help-toggle { display: flex; width: 100%; justify-content: space-between; gap: 1rem; text-align: left; background: var(--paper); border: 0; border-radius: 12px; padding: .9rem 1rem; font: 600 .95rem var(--font-body); color: var(--petrol-900); cursor: pointer; }
.help-toggle:hover { background: var(--paper-2); }
.help-body { padding: 1rem 1rem .25rem; color: var(--ink-soft); font-size: .95rem; display: grid; gap: .75rem; }
.help-body ol { margin: 0; padding-left: 1.2rem; display: grid; gap: .5rem; }
.reveal { display: grid; }
.reveal-enter-active { transition: opacity .3s ease, transform .3s ease; }
.reveal-enter-from { opacity: 0; transform: translateY(-8px); }
.more { border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); padding: .9rem 0; }
.more[open] { display: grid; gap: 1.4rem; }
.more summary { font-weight: 700; cursor: pointer; color: var(--petrol-900); }
.opt { font-weight: 500; color: var(--ink-soft); }
.hp { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
.consents { display: grid; gap: 1rem; background: var(--paper); border-radius: 14px; padding: 1.1rem; }
.check { display: grid; grid-template-columns: 1.5rem 1fr; gap: .2rem .8rem; font-size: .93rem; line-height: 1.5; }
.check input { width: 1.4rem; height: 1.4rem; margin: .1rem 0 0; accent-color: var(--petrol-800); }
.check .err { grid-column: 2; }
.req { color: var(--ink-soft); font-size: .8rem; white-space: nowrap; }
.has-error.check { outline: 1.5px solid var(--danger); outline-offset: 6px; border-radius: 6px; }
.actions { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-top: .5rem; }
.actions .btn { flex: 0 1 auto; }
@media (max-width: 520px) { .actions { flex-direction: column-reverse; } .actions .btn { width: 100%; } }
.note { font-size: .85rem; color: var(--ink-soft); }
.success { display: grid; justify-items: start; gap: 1rem; padding: 1rem 0; }
.success h3 { font-size: 1.8rem; }
.success p { color: var(--ink-soft); max-width: 32rem; }
</style>
