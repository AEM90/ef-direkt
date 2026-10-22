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
          Hinter Energie &amp; Finanz Direkt steht Sergej Leiker. Mein Anspruch ist es, Ihre Energie- und Finanzthemen
          verständlich einzuordnen und Ihnen einen festen Ansprechpartner zu bieten, statt Sie mit einer anonymen Hotline allein zu lassen.
        </p>
        <p>
          Persönlich, jährlich, optimiert: Das ist das Leitbild, nach dem ich arbeite. Sie schildern mir Ihre Situation,
          ich sehe sie mir in Ruhe an und melde mich auf dem Weg bei Ihnen, den Sie bevorzugen.
        </p>
        <p class="sig">[PLATZHALTER: Qualifikationen, Erlaubnisse/Registrierungen, Werdegang und persönliche Worte von Sergej Leiker]</p>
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
.sig { color: var(--ink-soft); font-style: italic; border-left: 3px solid var(--gold-strong); padding-left: 1rem; }
</style>
