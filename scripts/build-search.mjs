// scripts/build-search.mjs
// Z public/data/points.json a public/data/d/*.json postaví malý vyhľadávací index
// public/data/search.json — načíta sa až po otvorení vyhľadávania (Ctrl+F).
//
// Jeden záznam = jedna žiadosť (prvý riadok s daným kódom žiadosti):
//   p: [index riadku, názov projektu, index prijímateľa, IČO, index výzvy]
//   r: zoznam prijímateľov, v: zoznam výziev (opakujúce sa texty uložené raz)
//
// Spustenie v koreni projektu (po prepare-data.mjs):
//   node scripts/build-search.mjs [public/data]

import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DETAIL_CHUNK } from '../src/poo-data.mjs'

const dir = process.argv[2] || 'public/data'
const { rows } = JSON.parse(readFileSync(join(dir, 'points.json'), 'utf8'))

const recs = new Array(rows.length)
for (const f of readdirSync(join(dir, 'd'))) {
  if (!/^\d+\.json$/.test(f)) continue
  const c = parseInt(f, 10)
  const { k, r } = JSON.parse(readFileSync(join(dir, 'd', f), 'utf8'))
  r.forEach((row, j) => {
    const o = {}
    k.forEach((key, x) => { if (row?.[x] != null) o[key] = row[x] })
    recs[c * DETAIL_CHUNK + j] = o
  })
}

function makeDict() {
  const list = [''], idx = new Map([['', 0]])
  return { list, id(v) { if (!idx.has(v)) { idx.set(v, list.length); list.push(v) } return idx.get(v) } }
}
const R = makeDict(), V = makeDict()
const str = (v) => (v == null ? '' : String(v)).replace(/\s+/g, ' ').trim()
const seen = new Set()
const p = []
rows.forEach((row, i) => {
  const app = row[10] ?? i
  if (seen.has(app)) return
  seen.add(app)
  const o = recs[i] || {}
  const name = str(o['názov projektu'])
  const rec = str(o['prijímateľ meno a priezvisko / názov'])
  const ico = str(o['prijímateľ ičo'])
  const vyz = str(o['názov výzvy'])
  if (!name && !rec && !ico && !vyz) return
  p.push([i, name, R.id(rec), ico, V.id(vyz)])
})

const out = JSON.stringify({ r: R.list, v: V.list, p })
writeFileSync(join(dir, 'search.json'), out)
console.log(`search.json: ${p.length} žiadostí, ${R.list.length} prijímateľov, ${V.list.length} výziev, ${(out.length / 1e6).toFixed(2)} MB`)
