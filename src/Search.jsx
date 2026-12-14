import { useEffect, useMemo, useRef, useState } from 'react'

// Vyhľadávanie projektov (Ctrl+F / ⌘F). Index /data/search.json sa načíta až pri prvom otvorení.
// Hľadá v názve projektu, prijímateľovi, IČO, výzve, obci a okrese — bez ohľadu na diakritiku.

const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const LIMIT = 50

let indexPromise = null
function loadIndex() {
  if (!indexPromise) {
    indexPromise = fetch('/data/search.json')
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() })
      .catch((e) => { indexPromise = null; throw e })
  }
  return indexPromise
}

const eur = (n) => n > 0
  ? (n >= 1e6 ? (n / 1e6).toLocaleString('sk', { maximumFractionDigits: 1 }) + ' mil. €'
    : Math.round(n).toLocaleString('sk') + ' €')
  : ''

export default function Search({ open, onClose, data, grpMeta, onPick }) {
  const [idx, setIdx] = useState(null)
  const [err, setErr] = useState(null)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setErr(null)
    loadIndex().then(setIdx).catch((e) => setErr(e.message))
    setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select() }, 20)
  }, [open])

  // predpočítaný text na hľadanie — raz po načítaní indexu
  const hay = useMemo(() => {
    if (!idx || !data.length) return null
    return idx.p.map(([i, name, ri, ico, vi]) => {
      const d = data[i] || {}
      return norm([name, idx.r[ri], ico, name ? '' : idx.v[vi], d.obec, d.okres].join(' \u0001 '))
    })
  }, [idx, data])

  const { results, total } = useMemo(() => {
    const terms = norm(q).split(/\s+/).filter((t) => t.length > 1 || /\d/.test(t))
    if (!hay || !terms.length) return { results: [], total: 0 }
    const first = terms[0]
    const hits = []
    let total = 0
    for (let k = 0; k < hay.length; k++) {
      const h = hay[k]
      if (!terms.every((t) => h.includes(t))) continue
      total++
      if (hits.length < 400) hits.push({ k, score: h.startsWith(first) ? 0 : h.indexOf(first) })
    }
    hits.sort((a, b) => a.score - b.score)
    return { results: hits.slice(0, LIMIT).map((h) => h.k), total }
  }, [q, hay])

  useEffect(() => { setSel(0) }, [q])
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  if (!open) return null

  const pick = (k) => { const row = idx.p[k]; if (row) { onPick(row[0]); onClose() } }
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose() }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
    else if (e.key === 'Enter' && results[sel] != null) { e.preventDefault(); pick(results[sel]) }
  }

  return (
    <div className="srch-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="srch" role="dialog" aria-modal="true" aria-label="Hľadať projekty">
        <div className="srch-bar">
          <span className="srch-ico" aria-hidden="true">🔍</span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Názov projektu, prijímateľ, IČO, obec…"
            aria-label="Hľadať projekty"
            aria-controls="srch-list"
            autoComplete="off"
            spellCheck="false"
          />
          <kbd>Esc</kbd>
        </div>

        <div className="srch-body" ref={listRef}>
          {err ? <p className="srch-msg">❌ Vyhľadávanie sa nepodarilo načítať ({err}).</p>
            : !hay ? <p className="srch-msg">⏳ Načítavam zoznam projektov…</p>
            : !q.trim() ? (
              <div className="srch-msg">
                <p>Hľadaj medzi <b>{idx.p.length.toLocaleString('sk')}</b> žiadosťami plánu obnovy.</p>
                <p className="srch-hint">Napríklad: <button onClick={() => setQ('škola')}>škola</button> <button onClick={() => setQ('Prešov')}>Prešov</button> <button onClick={() => setQ('nemocnica')}>nemocnica</button> <button onClick={() => setQ('vodozádržné')}>vodozádržné</button></p>
              </div>
            )
            : !results.length ? <p className="srch-msg">Nič sme nenašli. Skús iné slovo alebo časť názvu.</p>
            : (
              <ul id="srch-list" role="listbox" className="srch-list">
                {results.map((k, n) => {
                  const [i, name, ri, ico, vi] = idx.p[k]
                  const d = data[i] || {}
                  const meta = grpMeta(d.grp)
                  const suma = d.poo || d.pozad
                  return (
                    <li key={k} role="option" aria-selected={n === sel}
                      onMouseEnter={() => setSel(n)} onClick={() => pick(k)}>
                      <span className="srch-dot" style={{ background: meta.c }} title={meta.l} />
                      <span className="srch-main">
                        <b>{name || idx.v[vi] || 'Projekt bez názvu'}</b>
                        <span>{[idx.r[ri], ico && `IČO ${ico}`].filter(Boolean).join(' · ')}</span>
                      </span>
                      <span className="srch-side">
                        <span>{d.obec || d.okres}</span>
                        {suma > 0 && <b>{eur(suma)}</b>}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
        </div>

        {hay && q.trim() && results.length > 0 && (
          <div className="srch-foot">
            <span>{total > LIMIT ? `Zobrazených ${LIMIT} z ${total.toLocaleString('sk')} — spresni hľadanie` : `${total.toLocaleString('sk')} ${total === 1 ? 'výsledok' : total < 5 ? 'výsledky' : 'výsledkov'}`}</span>
            <span className="srch-keys"><kbd>↑</kbd><kbd>↓</kbd> výber · <kbd>Enter</kbd> ukázať na mape</span>
          </div>
        )}
      </div>
    </div>
  )
}
