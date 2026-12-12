// ── „Powered by“ — zdroje dát, tím a zdrojový kód ────────────────────────────
// Používa sa na konci úvodnej stránky aj dole v paneli mapy.

// Adresa Ostrovníka (prepojenie na tím ISPO). Keď bude nasadený, doplň sem
// napr. 'https://ostrovnik.pages.dev/#tim-ispo' — dovtedy je „Tím ISPO“ len text.
export const OSTROVNIK_URL = 'https://shared-state.pages.dev/#tim/ispo'
export const DATASET_URL = 'https://data.slovensko.sk/datasety/ba6af44e-51ca-4590-9774-d4aac63cec82'
export const ISPO_URL    = 'https://ispo.planobnovy.sk/vyzvy'


function Chip({ href, icon, children, title }) {
  if (!href) return <span className="cr-chip cr-chip-plain" title={title}>{icon}{children}</span>
  return (
    <a className="cr-chip" href={href} target="_blank" rel="noopener noreferrer" title={title}>{icon}{children}</a>
  )
}

export default function Credits({ compact = false }) {
  return (
    <div className={`cr${compact ? ' cr-compact' : ''}`}>
      <div className="cr-label">Powered by</div>
      <div className="cr-chips">
        <Chip href={DATASET_URL} icon="📊" title="Národný katalóg otvorených dát — Plán obnovy a odolnosti, prijímatelia">
          data.slovensko.sk
        </Chip>
        <Chip href={ISPO_URL} icon="🗂️" title="Informačný systém plánu obnovy — výzvy a žiadosti">
          ISPO
        </Chip>
        <Chip href={OSTROVNIK_URL} icon="👥" title="Tím, ktorý stojí za ISPO — Shared State">
          Tím ISPO · Shared State
        </Chip>
      </div>
    </div>
  )
}
