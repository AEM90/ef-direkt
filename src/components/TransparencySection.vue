<template>
  <section id="transparenz" class="trust" aria-labelledby="trust-title">
    <div class="wrap">
      <div class="head">
        <p class="eyebrow">Transparent erklärt</p>
        <h2 id="trust-title">Was wir tun – und was nicht</h2>
      </div>
      <ul class="cards">
        <li>
          <h3>Kostenlos für Sie</h3>
          <p>Beratung und Vermittlung kosten Sie nichts. Wir erhalten eine Provision vom Energieversorger bzw. dessen Vertriebspartner, wenn ein Vertrag zustande kommt.</p>
        </li>
        <li>
          <h3>Ihr Vertrag, Ihre Entscheidung</h3>
          <p>Den Liefervertrag schließen Sie direkt mit dem Energieversorger. Wir sind Vermittler, nicht Vertragspartner. Ob Sie wechseln, entscheiden allein Sie.</p>
        </li>
        <li>
          <h3>Für Privat und Gewerbe</h3>
          <p>Unser Schwerpunkt sind Privatkunden. Auch für Gewerbekunden prüfen wir Strom- und Gasverträge.</p>
        </li>
        <li>
          <h3>Warum „Finanz“ im Namen?</h3>
          <p>Es geht ums Geldsparen bei den Energiekosten. Versicherungen, Geldanlagen oder Darlehen vermitteln wir nicht.</p>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.trust { background: var(--paper); padding: clamp(3rem, 7vw, 5rem) 0 clamp(1rem, 3vw, 2rem); }
.head { display: grid; gap: .6rem; margin-bottom: 2rem; }
.head h2 { font-size: clamp(1.7rem, 3.2vw, 2.4rem); }
.cards { list-style: none; margin: 0; padding: 0; display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(235px, 1fr)); }
.cards li { background: var(--white); border: 1px solid var(--line); border-top: 4px solid var(--gold-strong); border-radius: var(--radius); padding: 1.3rem 1.3rem 1.4rem; box-shadow: var(--shadow); }
.cards h3 { font-size: 1.2rem; margin-bottom: .5rem; color: var(--petrol-900); }
.cards p { font-size: .975rem; color: var(--ink-soft); }
</style>
