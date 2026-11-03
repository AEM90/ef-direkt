<template>
  <section class="hero" aria-labelledby="hero-title">
    <div class="glow" aria-hidden="true" />
    <div class="wrap grid">
      <div class="copy">
        <p class="eyebrow">Persönlich · Jährlich · Optimiert</p>
        <h1 id="hero-title">Ihre Energiekosten im Blick – <em>persönlich geprüft, für Sie kostenlos.</em></h1>
        <p class="lead">
          Wir prüfen Ihre Strom- und Gasverträge persönlich und vermitteln auf Wunsch einen passenden Tarif.
          Senden Sie uns Ihre aktuellen Daten, wir sehen sie uns an und melden uns direkt bei Ihnen.
        </p>
        <div class="ctas">
          <a href="#anfrage" class="btn btn-gold">Jetzt Anfrage stellen <span aria-hidden="true">→</span></a>
          <a href="#ablauf" class="link">So läuft es ab</a>
        </div>
        <ul class="facts" aria-label="Das Wichtigste in Kürze">
          <li>Für Sie kostenlos</li>
          <li>Privat- und Gewerbekunden</li>
          <li>Vertrag direkt mit dem Versorger</li>
        </ul>
      </div>

      <ol id="ablauf" class="steps" aria-label="So läuft es ab">
        <li>
          <span class="n">1</span>
          <div><h2>Daten senden</h2><p>Aktueller Versorger, Tarif und Jahresverbrauch. Auf Wunsch mit Ihrer Abrechnung als Anhang.</p></div>
        </li>
        <li>
          <span class="n">2</span>
          <div><h2>Persönlich prüfen</h2><p>Wir sehen uns Ihre Angaben an und bewerten Ihre Situation.</p></div>
        </li>
        <li>
          <span class="n">3</span>
          <div><h2>Rückmeldung erhalten</h2><p>Sie hören von uns – per Telefon, E-Mail oder WhatsApp, ganz wie Sie möchten.</p></div>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.hero { position: relative; overflow: hidden; background: linear-gradient(160deg, var(--petrol-900) 0%, var(--petrol-800) 55%, #14505b 100%); color: #fff; padding: clamp(3.5rem, 8vw, 6.5rem) 0 clamp(4rem, 9vw, 7rem); }
.glow { position: absolute; right: -12%; top: -30%; width: 60vw; max-width: 760px; aspect-ratio: 1; border-radius: 50%; background: radial-gradient(circle, rgb(224 173 79 / .22), transparent 62%); pointer-events: none; }
.hero::after { content: ''; position: absolute; left: -8%; bottom: -35%; width: 46vw; max-width: 560px; aspect-ratio: 1; border-radius: 50%; background: radial-gradient(circle, rgb(113 167 53 / .2), transparent 65%); pointer-events: none; }
.grid { position: relative; z-index: 1; display: grid; gap: 3rem; align-items: center; }
@media (min-width: 960px) { .grid { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 5rem; } }
.copy { display: grid; gap: 1.5rem; justify-items: start; animation: rise .8s cubic-bezier(.2,.7,.2,1) both; }
.eyebrow { color: var(--gold); }
h1 { font-size: clamp(2.3rem, 5.6vw, 4.2rem); font-variation-settings: 'opsz' 96; }
h1 em { font-style: italic; font-weight: 500; color: var(--gold); }
.lead { font-size: clamp(1.05rem, 1.6vw, 1.25rem); color: #cfe0e3; max-width: 38rem; }
.ctas { display: flex; flex-wrap: wrap; align-items: center; gap: 1.25rem 2rem; margin-top: .5rem; }
.facts { list-style: none; margin: .25rem 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: .6rem; }
.facts li { font-size: .9rem; font-weight: 600; color: #e6f0f2; padding: .35rem .85rem; border: 1px solid rgb(255 255 255 / .22); border-radius: 999px; }
.facts li::before { content: '✓'; color: var(--gold); margin-right: .45rem; font-weight: 800; }
.link { color: #fff; font-weight: 600; text-underline-offset: 5px; text-decoration-color: var(--gold); text-decoration-thickness: 2px; }
.link:hover { color: var(--gold); }
.steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 1rem; counter-reset: s; animation: rise .8s .15s cubic-bezier(.2,.7,.2,1) both; }
.steps li { display: flex; gap: 1.1rem; padding: 1.25rem 1.4rem; background: rgb(255 255 255 / .07); border: 1px solid rgb(255 255 255 / .14); border-radius: 16px; backdrop-filter: blur(4px); }
.steps li:nth-child(2) { margin-left: clamp(0rem, 3vw, 2rem); }
.steps li:nth-child(3) { margin-left: clamp(0rem, 6vw, 4rem); }
.n { flex: none; display: grid; place-items: center; width: 2.4rem; height: 2.4rem; border-radius: 50%; background: var(--gold); color: var(--petrol-950); font-weight: 800; font-family: var(--font-display); }
.steps h2 { font-size: 1.25rem; margin-bottom: .25rem; }
.steps p { color: #cfe0e3; font-size: .975rem; }
@keyframes rise { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: none; } }
</style>
