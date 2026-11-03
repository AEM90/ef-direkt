<script setup>
import { company } from '../content/company.js'
</script>

<template>
  <section id="ueber-uns" class="about" aria-labelledby="about-title">
    <div class="wrap grid">
      <figure class="portrait">
        <!-- PLATZHALTER: Porträtfoto von Sergej Leiker (z. B. /public/sergej-leiker.jpg) und <img> statt dieses Blocks einsetzen -->
        <div class="ph" role="img" aria-label="Platzhalter für das Porträt von Sergej Leiker">
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="46" r="20" /><path d="M20 112c3-26 20-40 40-40s37 14 40 40z" /></svg>
          <span>Porträtfoto folgt</span>
        </div>
        <figcaption>Sergej Leiker</figcaption>
      </figure>

      <div class="text">
        <p class="eyebrow">Über uns</p>
        <h2 id="about-title">Ihr Ansprechpartner: Sergej Leiker</h2>
        <p class="draft-tag">Textentwurf – wird vor Veröffentlichung durch Herrn Leiker geprüft und ergänzt</p>
        <p>
          Energie &amp; Finanz Direkt ist ein Einzelunternehmen von Sergej Leiker in {{ company.ort }}. Ich vermittle Strom- und Gaslieferverträge
          und sehe mir Ihre aktuelle Situation persönlich an. Sie haben bei mir einen festen Ansprechpartner und erreichen mich auf dem Weg, den Sie bevorzugen.
        </p>
        <dl class="facts">
          <div><dt>Was ich tue</dt><dd>Strom- und Gasverträge prüfen und passende Tarife vermitteln</dd></div>
          <div><dt>Für wen</dt><dd>Privatkunden, ebenso Gewerbekunden</dd></div>
          <div><dt>Was es Sie kostet</dt><dd>Nichts. Ich werde vom Energieversorger bzw. dessen Vertriebspartner vergütet, wenn ein Vertrag zustande kommt.</dd></div>
          <div><dt>Wer Vertragspartner ist</dt><dd>Der Energieversorger. Ich bin Vermittler, nicht Lieferant.</dd></div>
        </dl>
        <p class="sig">[PLATZHALTER: Werdegang, Erfahrung und persönliche Worte von Sergej Leiker – nur Angaben, die er selbst bestätigt]</p>
        <a href="#anfrage" class="btn btn-dark">Gespräch anfragen</a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.about { background: var(--paper-2); padding: clamp(4rem, 9vw, 7rem) 0; }
.grid { display: grid; gap: 3rem; align-items: center; }
@media (min-width: 860px) { .grid { grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: 5rem; } }
.portrait { margin: 0; max-width: 380px; width: 100%; }
.ph { aspect-ratio: 4/5; display: grid; place-content: center; justify-items: center; gap: .75rem; border-radius: 28px 28px 120px 28px; background: linear-gradient(160deg, var(--petrol-800), var(--petrol-700)); color: #cfe0e3; box-shadow: var(--shadow); position: relative; overflow: hidden; }
.ph::after { content: ''; position: absolute; right: -20%; bottom: -20%; width: 70%; aspect-ratio: 1; border-radius: 50%; background: radial-gradient(circle, rgb(224 173 79 / .45), transparent 65%); }
.ph svg { width: 45%; fill: rgb(255 255 255 / .22); }
.ph span { font-size: .9rem; position: relative; z-index: 1; }
figcaption { margin-top: .9rem; font-family: var(--font-display); font-size: 1.15rem; color: var(--petrol-900); }
.text { display: grid; gap: 1.2rem; justify-items: start; }
.text h2 { font-size: clamp(1.9rem, 3.6vw, 2.7rem); }
.text p { max-width: 38rem; }
.draft-tag { font-size: .85rem; font-weight: 700; background: #fff3d6; color: var(--gold-ink); padding: .35rem .8rem; border-radius: 99px; }
.facts { display: grid; gap: .8rem; margin: 0; max-width: 38rem; width: 100%; }
.facts > div { display: grid; gap: .15rem; padding-bottom: .8rem; border-bottom: 1px solid var(--line); }
.facts dt { font-size: .8rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--gold-ink); }
.facts dd { margin: 0; }
.sig { color: var(--ink-soft); font-style: italic; border-left: 3px solid var(--gold-strong); padding-left: 1rem; }
</style>
