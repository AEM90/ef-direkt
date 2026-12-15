<script setup>
import { nextTick, onMounted, reactive, ref, computed } from 'vue'
import FormField from './FormField.vue'
import { company } from '../content/company.js'
import { partnerRevocationUrl } from '../content/links.js'

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i
const initial = () => ({ name: '', email: '', vertrag: '', datum: '', nachricht: '', website: '' })
const form = reactive(initial())
const errors = reactive({})
const status = ref('idle') // idle | sending | success | error
const serverMessage = ref('')
const result = ref(null)
const startedAt = ref(Date.now())
const summary = ref(null)
const labels = { name: 'Name', email: 'E-Mail-Adresse', vertrag: 'Vertrag / Anfrage' }
const errorList = computed(() => Object.entries(errors).map(([k, v]) => ({ key: k, msg: v })))

function setErrors(e) {
  for (const k of Object.keys(errors)) delete errors[k]
  Object.assign(errors, e)
}
const clearError = (k) => delete errors[k]

function validate() {
  const e = {}
  const name = form.name.trim()
  if (name.length < 3 || !name.includes(' ')) e.name = 'Bitte geben Sie Vor- und Nachnamen an.'
  if (!EMAIL_RE.test(form.email.trim())) e.email = 'Bitte geben Sie eine gültige E-Mail-Adresse an.'
  if (form.vertrag.trim().length < 3) e.vertrag = 'Bitte geben Sie an, welchen Vertrag bzw. welche Anfrage Sie widerrufen möchten.'
  return e
}

async function submit() {
  const e = validate()
  setErrors(e)
  if (Object.keys(e).length) {
    await nextTick()
    return summary.value?.focus()
  }
  status.value = 'sending'
  serverMessage.value = ''
  try {
    const res = await fetch('/api/widerruf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, startedAt: startedAt.value }),
    })
    const body = await res.json().catch(() => ({}))
    if (res.ok && body.ok) {
      status.value = 'success'
      serverMessage.value = body.message
      result.value = body
      Object.assign(form, initial())
      await nextTick()
      document.getElementById('widerruf-ok')?.focus()
      return
    }
    status.value = 'error'
    serverMessage.value = body.message || 'Der Widerruf konnte nicht übermittelt werden. Bitte versuchen Sie es erneut.'
    if (body.fields && typeof body.fields === 'object') setErrors(body.fields)
  } catch {
    status.value = 'error'
    serverMessage.value = `Keine Verbindung zum Server. Ihre Eingaben bleiben erhalten. Alternativ senden Sie Ihren Widerruf per E-Mail an ${company.email}.`
  }
  await nextTick()
  summary.value?.focus()
}
function focusField(key) {
  document.getElementById(`w-${key}`)?.focus()
}
onMounted(() => {
  startedAt.value = Date.now()
  document.title = 'Vertrag widerrufen – Energie & Finanz Direkt'
})
</script>

<template>
  <main id="main" class="revoke">
    <div class="wrap">
      <a href="/" class="back">← Zur Startseite</a>
      <h1>Vertrag widerrufen</h1>

      <div class="choose">
        <div class="opt current">
          <h2>Persönliche Anfrage oder Beratung</h2>
          <p>Sie haben über unser Anfrageformular oder im persönlichen Gespräch mit uns einen Vertrag geschlossen? Widerrufen Sie ihn direkt hier mit dem Formular unten.</p>
        </div>
        <div class="opt">
          <h2>Online selbst berechnet</h2>
          <p>Sie haben einen Tarif über „Selbst berechnen“ (Online-Tarifrechner) abgeschlossen? Dafür gibt es eine eigene Widerrufsseite.</p>
          <a :href="partnerRevocationUrl" target="_blank" rel="noopener" class="btn btn-ghost">Tarifrechner-Vertrag widerrufen <span aria-hidden="true">↗</span></a>
        </div>
      </div>

      <div class="card">
        <div v-if="status === 'success' && result" id="widerruf-ok" class="success" role="status" tabindex="-1">
          <h2>Widerruf eingegangen</h2>
          <p>{{ serverMessage }}</p>
          <dl class="receipt">
            <div><dt>Eingang</dt><dd>{{ result.eingang }}</dd></div>
            <div><dt>Name</dt><dd>{{ result.daten?.name }}</dd></div>
            <div><dt>Vertrag / Anfrage</dt><dd>{{ result.daten?.vertrag }}</dd></div>
            <div v-if="result.daten?.datum"><dt>Datum</dt><dd>{{ result.daten.datum }}</dd></div>
            <div><dt>Eingangsbestätigung an</dt><dd>{{ result.daten?.email }}</dd></div>
          </dl>
          <a href="/" class="btn btn-ghost">Zur Startseite</a>
        </div>

        <form v-else novalidate autocomplete="on" @submit.prevent="submit">
          <h2>Widerruf für persönliche Anfragen</h2>
          <p class="intro">Füllen Sie die Felder aus und klicken Sie auf „Widerruf bestätigen“. Sie erhalten sofort eine Eingangsbestätigung per E-Mail mit Datum und Uhrzeit.</p>

          <div v-if="errorList.length || status === 'error'" ref="summary" class="summary" role="alert" tabindex="-1">
            <strong>{{ status === 'error' && serverMessage ? serverMessage : 'Bitte prüfen Sie Ihre Eingaben:' }}</strong>
            <ul v-if="errorList.length">
              <li v-for="e in errorList" :key="e.key"><a href="#" @click.prevent="focusField(e.key)">{{ labels[e.key] || e.key }}: {{ e.msg }}</a></li>
            </ul>
          </div>

          <fieldset :disabled="status === 'sending'">
            <FormField id="w-name" label="Vor- und Nachname" :error="errors.name" v-slot="{ describedby, invalid }">
              <input id="w-name" v-model="form.name" class="input" type="text" maxlength="120" autocomplete="name" required :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('name')" />
            </FormField>
            <FormField id="w-vertrag" label="Welchen Vertrag bzw. welche Anfrage möchten Sie widerrufen?" hint="z. B. Strom- oder Gasvermittlung, Lieferadresse, ggf. Kunden- oder Vertragsnummer" :error="errors.vertrag" v-slot="{ describedby, invalid }">
              <textarea id="w-vertrag" v-model="form.vertrag" class="input" rows="3" maxlength="1000" required :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('vertrag')" />
            </FormField>
            <FormField id="w-datum" label="Datum des Vertragsschlusses bzw. der Anfrage" optional v-slot="{ describedby }">
              <input id="w-datum" v-model="form.datum" class="input" type="text" maxlength="40" placeholder="z. B. 10.12.2026" :aria-describedby="describedby" />
            </FormField>
            <FormField id="w-email" label="E-Mail-Adresse für die Eingangsbestätigung" :error="errors.email" v-slot="{ describedby, invalid }">
              <input id="w-email" v-model="form.email" class="input" type="email" maxlength="160" autocomplete="email" required placeholder="name@beispiel.de" :aria-describedby="describedby" :aria-invalid="invalid" @input="clearError('email')" />
            </FormField>
            <FormField id="w-nachricht" label="Ergänzende Nachricht" optional v-slot="{ describedby }">
              <textarea id="w-nachricht" v-model="form.nachricht" class="input" rows="2" maxlength="2000" :aria-describedby="describedby" />
            </FormField>

            <div class="hp" aria-hidden="true">
              <label>Bitte leer lassen <input v-model="form.website" type="text" tabindex="-1" autocomplete="off" /></label>
            </div>

            <p class="note">Mit dem Absenden erklären Sie den Widerruf des angegebenen Vertrags. Ihre Angaben verwenden wir nur zur Bearbeitung des Widerrufs (<a href="/datenschutz" target="_blank" rel="noopener">Datenschutz</a>).</p>
            <button type="submit" class="btn btn-gold" :disabled="status === 'sending'">{{ status === 'sending' ? 'Wird gesendet …' : 'Widerruf bestätigen' }}</button>
          </fieldset>
        </form>
      </div>
      <p class="alt">Sie können den Widerruf auch formlos per E-Mail an <a :href="'mailto:' + company.email">{{ company.email }}</a> oder per Post an {{ company.firma }}, {{ company.strasse }}, {{ company.plz }} {{ company.ort }} erklären.</p>
    </div>
  </main>
</template>

<style scoped>
.revoke { padding: 3rem 0 6rem; min-height: 60vh; }
.wrap { max-width: 760px; display: grid; gap: 1.5rem; }
h1 { font-size: clamp(2rem, 4vw, 3rem); }
.back { font-weight: 600; }
.choose { display: grid; gap: 1rem; }
@media (min-width: 680px) { .choose { grid-template-columns: 1fr 1fr; } }
.opt { background: var(--paper-2); border-radius: 16px; padding: 1.2rem; display: grid; gap: .6rem; align-content: start; justify-items: start; border: 1.5px solid transparent; }
.opt.current { border-color: var(--petrol-800); background: #fff; }
.opt h2 { font-size: 1.15rem; }
.opt p { font-size: .95rem; color: var(--ink-soft); }
.card { background: #fff; border-radius: 22px; box-shadow: var(--shadow); padding: clamp(1.25rem, 4vw, 2.5rem); border: 1px solid var(--line); }
form h2, .success h2 { font-size: 1.5rem; }
.intro { color: var(--ink-soft); margin: .4rem 0 1.4rem; }
fieldset { border: 0; padding: 0; margin: 0; min-width: 0; display: grid; gap: 1.3rem; justify-items: stretch; }
fieldset .btn { justify-self: start; }
.summary { background: var(--danger-bg); border: 1.5px solid var(--danger); color: #6e1810; border-radius: 12px; padding: 1rem 1.2rem; margin-bottom: 1.5rem; font-size: .95rem; }
.summary ul { margin: .5rem 0 0; padding-left: 1.2rem; }
.summary a { color: #6e1810; }
.hp { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
.note { font-size: .88rem; color: var(--ink-soft); }
.success { display: grid; gap: 1rem; justify-items: start; outline: none; }
.receipt { display: grid; gap: .6rem; margin: 0; width: 100%; }
.receipt > div { display: grid; grid-template-columns: minmax(8rem, 12rem) 1fr; gap: 1rem; border-bottom: 1px solid var(--line); padding-bottom: .5rem; }
.receipt dt { font-weight: 700; color: var(--petrol-900); }
.receipt dd { margin: 0; white-space: pre-wrap; }
.alt { font-size: .93rem; color: var(--ink-soft); }
</style>
