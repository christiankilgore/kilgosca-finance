import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { initializeApp } from 'firebase/app'
import {
  getFirestore, doc, collection, onSnapshot, setDoc,
  addDoc, deleteDoc, query, orderBy, serverTimestamp
} from 'firebase/firestore'
import { getAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth'

// ─── Firebase ────────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
}
const app  = initializeApp(firebaseConfig)
const db   = getFirestore(app)
const auth = getAuth(app)

// ─── Default data (mirrors reference app exactly) ────────────────────────────
const DEFAULT_SETTINGS = {
  familyName: 'Kilgosca',
  salaries:    { Christian: 5325, Adriana: 1750 },
  salaryDays:  { Christian: 27,   Adriana: 29   },
  savingsGoal: 1700,
  budgets: {
    Comida: 600, Gasolina: 240, Gatas: 50, Cintia: 270, Ocio: 320,
    Oliver: 50, Gimnasio: 150, Parking: 0, Casa: 0, Extra: 0,
    Ropa: 0, Farmacia: 0, Subscripciones: 56,
    'Peaje + Parking': 90, Internet: 66, Luz: 70, Gas: 0,
  },
  fixed: [
    { id:'f1',  label:'Papa + Seguro',       amount:700  },
    { id:'f2',  label:'Hipoteca + Securitas', amount:1135 },
    { id:'f3',  label:'Guarderia Oliver',     amount:535  },
    { id:'f4',  label:'Prestamo Invisalign',  amount:54   },
    { id:'f5',  label:'Prestamo Smart',       amount:155  },
    { id:'f6',  label:'Cuota AMEX',           amount:65   },
    { id:'f7',  label:'Pago Eugin',           amount:550  },
    { id:'f8',  label:'Seguro Sanitas',       amount:123  },
    { id:'f9',  label:'Seguro Moto',          amount:170  },
    { id:'f10', label:'Cuota Comunidad',      amount:500  },
    { id:'f11', label:'Agua',                 amount:60   },
    { id:'f12', label:'Internet',             amount:66   },
    { id:'f13', label:'Luz',                  amount:70   },
    { id:'f14', label:'Peaje + Parking',      amount:90   },
    { id:'f15', label:'Subscripciones',       amount:56   },
  ],
  fixedOverrides: {
    '2026-3': { f6:245, f7:547, f1:653, f13:106, f14:130, f15:22 },
  },
  annualData: {
    salaryChristian: [4790,4790,4790,5325,5325,5325,5325,5325,5325,5325,5325,5325],
    salaryAdriana:   [1750,1750,1750,1750,1750,1750,1750,1750,1750,1750,1750,1750],
  },
  patrimony: {
    liquidSavings: 1350, amazonShares: 5900,
    pensionChristian: 3478, sp500Oliver: 8300,
  },
  investments: { pensionMonthly: 375, sp500Monthly: 100 },
}

const CAT_EMOJI = {
  Comida:'🛒', Gasolina:'⛽', Gatas:'🐱', Cintia:'💄', Ocio:'🎉',
  Oliver:'👶', Gimnasio:'💪', Parking:'🅿️', Casa:'🏠', Extra:'✨',
  Ropa:'👗', Farmacia:'💊', Subscripciones:'📱',
  'Peaje + Parking':'🛣️', Internet:'🌐', Luz:'💡', Gas:'🔥',
}

const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

// ─── Cycle helpers ────────────────────────────────────────────────────────────
// Cycle "month/year": runs from day 27 of (month-1) to day 26 of month
function cycleRange(year, month) {
  return {
    start: new Date(year, month - 2, 27),
    end:   new Date(year, month - 1, 26),
  }
}
function currentCycle() {
  const now = new Date(), d = now.getDate(), m = now.getMonth()+1, y = now.getFullYear()
  if (d >= 27) return m === 12 ? {year:y+1,month:1} : {year:y,month:m+1}
  return {year:y,month:m}
}
function inCycle(dateStr, year, month) {
  const {start,end} = cycleRange(year,month)
  const d = new Date(dateStr+'T00:00:00')
  return d >= start && d <= end
}

// ─── Formatting ───────────────────────────────────────────────────────────────
const eur = n => '€' + Math.abs(Math.round(n||0)).toLocaleString('es-ES')

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Buenos días'
  if (h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

// ─── Shared small components ──────────────────────────────────────────────────
function Editable({ value, onSave, large }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft]     = useState('')
  const ref = useRef()
  useEffect(() => { if (editing && ref.current) ref.current.select() }, [editing])
  if (!editing) return (
    <span onClick={() => { setDraft(String(value)); setEditing(true) }}
      style={{ cursor:'pointer', display:'inline-flex', alignItems:'center', gap:4 }}>
      <span style={{ fontWeight:700, fontSize: large ? 'inherit' : undefined }}>{eur(value)}</span>
      <span style={{ fontSize:10, opacity:.35 }}>✏</span>
    </span>
  )
  return (
    <input ref={ref} type="number" value={draft}
      onChange={e => setDraft(e.target.value)}
      onBlur={() => { onSave(parseFloat(draft)||0); setEditing(false) }}
      onKeyDown={e => {
        if (e.key==='Enter')  { onSave(parseFloat(draft)||0); setEditing(false) }
        if (e.key==='Escape') setEditing(false)
      }}
      style={{ width:90, border:'2px solid var(--accent)', borderRadius:8,
               padding:'2px 8px', fontSize:'inherit', fontWeight:700,
               background:'var(--surface)', color:'var(--text)', textAlign:'right' }}
    />
  )
}

function Bar({ pct, color }) {
  const c = color || (pct > 100 ? 'var(--bad)' : pct > 75 ? 'var(--warn)' : 'var(--accent)')
  return (
    <div style={{ background:'var(--surface2)', borderRadius:6, height:6, overflow:'hidden' }}>
      <div style={{ height:'100%', width:`${Math.min(pct,100)}%`, background:c, borderRadius:6, transition:'width .4s' }} />
    </div>
  )
}

function Card({ children, style, noPad }) {
  return (
    <div style={{ background:'var(--surface)', borderRadius:16, boxShadow:'0 1px 8px rgba(0,0,0,.07)',
                  padding: noPad ? 0 : '18px 18px', ...style }}>
      {children}
    </div>
  )
}

function SectionTitle({ children }) {
  return <div style={{ fontSize:11, letterSpacing:2, textTransform:'uppercase',
                       color:'var(--text3)', fontWeight:700, marginBottom:14 }}>{children}</div>
}

// ─── Add/Edit Modal ───────────────────────────────────────────────────────────
function AddModal({ settings, onAdd, onClose }) {
  const [amount, setAmount]   = useState('')
  const [cat,    setCat]      = useState(Object.keys(settings.budgets).find(c => settings.budgets[c] > 0) || 'Comida')
  const [desc,   setDesc]     = useState('')
  const [date,   setDate]     = useState(new Date().toISOString().slice(0,10))

  const submit = async e => {
    e.preventDefault()
    if (!amount) return
    await onAdd({ amount:parseFloat(amount), category:cat, description:desc, date })
    onClose()
  }

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.6)', zIndex:400,
                  display:'flex', alignItems:'flex-end', justifyContent:'center' }}
         onClick={e => e.target===e.currentTarget && onClose()}>
      <form onSubmit={submit} style={{ background:'var(--surface)', width:'100%', maxWidth:520,
                                       borderRadius:'20px 20px 0 0', padding:'24px 24px 40px' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:22 }}>
          <h3 style={{ fontSize:20, fontWeight:800, color:'var(--text)' }}>Añadir gasto</h3>
          <button type="button" onClick={onClose}
            style={{ background:'var(--surface2)', border:'none', borderRadius:'50%',
                     width:32, height:32, cursor:'pointer', fontSize:18, color:'var(--text2)' }}>✕</button>
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div>
            <div style={lblS}>IMPORTE</div>
            <input type="number" value={amount} onChange={e=>setAmount(e.target.value)}
              placeholder="0.00" step="0.01" required autoFocus style={{ ...inpS, fontSize:28, fontWeight:800 }} />
          </div>
          <div>
            <div style={lblS}>CATEGORÍA</div>
            <select value={cat} onChange={e=>setCat(e.target.value)} style={inpS}>
              {Object.keys(settings.budgets).map(c => (
                <option key={c} value={c}>{(CAT_EMOJI[c]||'💸')+' '+c}</option>
              ))}
            </select>
          </div>
          <div>
            <div style={lblS}>DESCRIPCIÓN</div>
            <input type="text" value={desc} onChange={e=>setDesc(e.target.value)}
              placeholder="Opcional..." style={inpS} />
          </div>
          <div>
            <div style={lblS}>FECHA</div>
            <input type="date" value={date} onChange={e=>setDate(e.target.value)} style={inpS} />
          </div>
          <button type="submit" style={{ background:'var(--accent)', color:'white', border:'none',
                                         borderRadius:14, padding:16, fontSize:16,
                                         fontWeight:700, cursor:'pointer', marginTop:4 }}>
            Añadir gasto
          </button>
        </div>
      </form>
    </div>
  )
}
const lblS = { fontSize:11, letterSpacing:2, color:'var(--text3)', fontWeight:700, marginBottom:8, textTransform:'uppercase', display:'block' }
const inpS = { width:'100%', border:'2px solid var(--border)', borderRadius:14, padding:'12px 16px',
               fontSize:16, background:'var(--surface)', color:'var(--text)',
               boxSizing:'border-box', outline:'none' }

// ─── Mini Sparkline Chart ─────────────────────────────────────────────────────
function Sparkline({ data, color = 'var(--accent)', height = 48 }) {
  if (!data || data.length < 2) return null
  const max   = Math.max(...data, 1)
  const w     = 200, h = height
  const pts   = data.map((v, i) => `${(i/(data.length-1))*w},${h - (v/max)*h}`)
  const area  = `M${pts.join('L')}L${w},${h}L0,${h}Z`
  const line  = `M${pts.join('L')}`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width:'100%', height }} preserveAspectRatio="none">
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity=".25"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <path d={area} fill="url(#sg)" />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

// ─── HOME TAB ─────────────────────────────────────────────────────────────────
function HomeTab({ settings, cycle, cycleTxs, spendByCat, totalSpent, totalFixed,
                   totalIncome, salary1, salary2, available, onAddTx, onDeleteTx }) {
  const [addOpen, setAddOpen] = useState(false)
  const totalBudget = Object.values(settings.budgets).reduce((s,v) => s+v, 0)
  const cyclePct    = (() => {
    const {start,end} = cycleRange(cycle.year,cycle.month)
    const total = end-start, elapsed = new Date()-start
    return Math.min(Math.round((elapsed/total)*100), 100)
  })()
  const budgetPct   = totalBudget ? Math.min(Math.round((totalSpent/totalBudget)*100), 999) : 0
  const daysLeft    = Math.max(0, Math.round((cycleRange(cycle.year,cycle.month).end - new Date()) / 864e5))
  const overBudget  = Object.entries(spendByCat).filter(([c,v]) => settings.budgets[c]>0 && v>settings.budgets[c])
  const recent      = [...cycleTxs].sort((a,b) => new Date(b.date)-new Date(a.date)).slice(0,5)

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      {/* Hero card */}
      <div style={{ background:'var(--hero-bg)', borderRadius:20, padding:'20px 22px', color:'var(--hero-text)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
          <div>
            <div style={{ fontSize:11, letterSpacing:2, color:'var(--accent)', textTransform:'uppercase', fontWeight:700 }}>
              ESTE CICLO · {MONTHS[cycleRange(cycle.year,cycle.month).start.getMonth()].toUpperCase().slice(0,3)} – {MONTHS[cycleRange(cycle.year,cycle.month).end.getMonth()].toUpperCase().slice(0,3)}
            </div>
            <div style={{ fontSize:13, color:'rgba(255,255,255,.55)', marginTop:4 }}>
              {available >= 0 ? 'Disponible para gastar' : 'Presupuesto superado'}
            </div>
          </div>
          <div style={{ background: available>=0 ? 'rgba(16,185,129,.2)' : 'rgba(239,68,68,.2)',
                        color: available>=0 ? '#4ADE80' : '#F87171',
                        fontSize:11, fontWeight:700, padding:'4px 10px', borderRadius:20,
                        letterSpacing:.5 }}>
            {available >= 0 ? '✓ Al día' : '⚠ Excedido'}
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'baseline', gap:8, marginBottom:4 }}>
          <span style={{ fontSize:42, fontWeight:900, color: available>=0 ? '#4ADE80' : '#F87171', lineHeight:1 }}>
            {available >= 0 ? eur(daysLeft > 0 ? available/daysLeft : available) : eur(available)}
          </span>
          {available >= 0 && daysLeft > 0 && <span style={{ fontSize:15, color:'rgba(255,255,255,.5)' }}>/día</span>}
        </div>
        <div style={{ fontSize:13, color:'rgba(255,255,255,.45)', marginBottom:18 }}>
          {daysLeft} días restantes · {eur(available)} disponible
        </div>
        {/* Dual progress */}
        <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'rgba(255,255,255,.45)', marginBottom:5 }}>
          <span>Progreso ciclo</span><span>{cyclePct}%</span>
        </div>
        <div style={{ background:'rgba(255,255,255,.1)', borderRadius:4, height:5, overflow:'hidden', marginBottom:8 }}>
          <div style={{ height:'100%', width:`${cyclePct}%`, background:'rgba(255,255,255,.3)', borderRadius:4 }} />
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'rgba(255,255,255,.45)', marginBottom:5 }}>
          <span>Presupuesto usado</span><span>{Math.min(budgetPct,100)}%</span>
        </div>
        <div style={{ background:'rgba(255,255,255,.1)', borderRadius:4, height:5, overflow:'hidden' }}>
          <div style={{ height:'100%', width:`${Math.min(budgetPct,100)}%`,
                        background: budgetPct>100 ? '#EF4444' : 'var(--accent)', borderRadius:4 }} />
        </div>
      </div>

      {/* Income & Expenses */}
      <div style={{ display:'flex', gap:12 }}>
        <Card style={{ flex:1 }}>
          <div style={{ fontSize:11, color:'var(--text3)', fontWeight:600, marginBottom:6 }}>↙ Ingresos</div>
          <div style={{ fontSize:22, fontWeight:800, color:'var(--good)' }}>{eur(totalIncome)}</div>
          <div style={{ fontSize:11, color:'var(--text3)', marginTop:4 }}>
            👤 {eur(salary1)} + {eur(salary2)}
          </div>
        </Card>
        <Card style={{ flex:1 }}>
          <div style={{ fontSize:11, color:'var(--text3)', fontWeight:600, marginBottom:6 }}>↗ Gastos</div>
          <div style={{ fontSize:22, fontWeight:800, color: totalSpent > totalBudget ? 'var(--bad)' : 'var(--text)' }}>{eur(totalSpent + totalFixed)}</div>
          <div style={{ fontSize:11, color:'var(--text3)', marginTop:4 }}>
            {eur(totalSpent)} var + {eur(totalFixed)} fijas
          </div>
        </Card>
      </div>

      {/* Over budget alert */}
      {overBudget.length > 0 && (
        <div style={{ background:'rgba(239,68,68,.08)', border:'1.5px solid rgba(239,68,68,.2)',
                      borderRadius:14, padding:'14px 16px' }}>
          <div style={{ fontSize:11, letterSpacing:2, color:'var(--bad)', fontWeight:700, marginBottom:10 }}>⚠ SOBREPASADO</div>
          {overBudget.map(([c,v]) => (
            <div key={c} style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
              <span style={{ fontSize:13 }}>{CAT_EMOJI[c]||'💸'} {c}</span>
              <span style={{ fontSize:13, fontWeight:700, color:'var(--bad)' }}>{eur(v)} / {eur(settings.budgets[c])}</span>
            </div>
          ))}
        </div>
      )}

      {/* Top categories */}
      <Card>
        <SectionTitle>Top categorías</SectionTitle>
        {Object.entries(settings.budgets).filter(([,b]) => b>0).map(([c,budget]) => {
          const spent = spendByCat[c]||0
          const p = budget ? Math.min(Math.round(spent/budget*100), 100) : 0
          return (
            <div key={c} style={{ marginBottom:14 }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                <span style={{ fontSize:14, color:'var(--text)' }}>{CAT_EMOJI[c]||'💸'} {c}</span>
                <span style={{ fontSize:13, fontWeight:700, color: spent>budget ? 'var(--bad)' : 'var(--text)' }}>
                  {eur(spent)} <span style={{ color:'var(--text3)', fontWeight:400 }}>/ {eur(budget)}</span>
                </span>
              </div>
              <Bar pct={p} />
            </div>
          )
        })}
      </Card>

      {/* Fixed bills */}
      <Card>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
          <SectionTitle style={{ margin:0 }}>Facturas fijas</SectionTitle>
          <span style={{ fontSize:16, fontWeight:800, color:'var(--text)' }}>{eur(totalFixed)}</span>
        </div>
        {settings.fixed.map(f => (
          <div key={f.id} style={{ display:'flex', justifyContent:'space-between',
                                   padding:'7px 0', borderBottom:'1px solid var(--border)' }}>
            <span style={{ fontSize:13, color:'var(--text2)' }}>{f.label}</span>
            <span style={{ fontSize:13, fontWeight:600, color:'var(--text)' }}>{eur(f.amount)}</span>
          </div>
        ))}
      </Card>

      {/* Recent transactions */}
      {recent.length > 0 && (
        <Card>
          <SectionTitle>Últimos gastos</SectionTitle>
          {recent.map(t => <TxRow key={t.id} t={t} onDelete={onDeleteTx} />)}
        </Card>
      )}

      {/* FAB */}
      <button onClick={() => setAddOpen(true)} style={{
        position:'fixed', bottom:80, right:20, width:56, height:56, borderRadius:'50%',
        background:'var(--accent)', border:'none', fontSize:28, cursor:'pointer', zIndex:100,
        boxShadow:'0 6px 24px rgba(13,148,136,.4)', color:'white', fontWeight:800,
        display:'flex', alignItems:'center', justifyContent:'center',
      }}>+</button>

      {addOpen && <AddModal settings={settings} onAdd={onAddTx} onClose={() => setAddOpen(false)} />}
    </div>
  )
}

// ─── ANALYSIS TAB ─────────────────────────────────────────────────────────────
function AnalysisTab({ settings, allTxs, cycle }) {
  // Build last 6 cycles data
  const cycles = useMemo(() => {
    const result = []
    for (let i = 5; i >= 0; i--) {
      let m = cycle.month - i, y = cycle.year
      while (m < 1) { m += 12; y-- }
      while (m > 12) { m -= 12; y++ }
      const txs = allTxs.filter(t => t.date && inCycle(t.date, y, m))
      const spent = txs.reduce((s, t) => s + (t.amount||0), 0)
      result.push({ label: MONTHS[m-1].slice(0,3), spent, month:m, year:y })
    }
    return result
  }, [allTxs, cycle])

  const spendByCat = useMemo(() => {
    const r = {}
    allTxs.filter(t => t.date && inCycle(t.date, cycle.year, cycle.month))
          .forEach(t => { r[t.category] = (r[t.category]||0) + (t.amount||0) })
    return r
  }, [allTxs, cycle])

  const maxSpent = Math.max(...cycles.map(c => c.spent), 1)

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <h2 style={{ fontSize:22, fontWeight:800, color:'var(--text)' }}>Análisis</h2>

      {/* 6-cycle bar chart */}
      <Card>
        <SectionTitle>Gasto últimos 6 ciclos</SectionTitle>
        <div style={{ display:'flex', alignItems:'flex-end', gap:8, height:100 }}>
          {cycles.map((c, i) => (
            <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
              <div style={{
                width:'100%', background: i===5 ? 'var(--accent)' : 'var(--surface2)',
                borderRadius:'6px 6px 0 0',
                height: `${Math.round((c.spent/maxSpent)*80)}px`,
                minHeight: c.spent > 0 ? 4 : 0,
                transition:'height .5s',
              }} />
              <span style={{ fontSize:10, color:'var(--text3)', fontWeight: i===5 ? 700 : 400 }}>{c.label}</span>
              {i === 5 && <span style={{ fontSize:10, color:'var(--accent)', fontWeight:700 }}>{eur(c.spent)}</span>}
            </div>
          ))}
        </div>
      </Card>

      {/* Category pie-style breakdown */}
      <Card>
        <SectionTitle>Desglose este ciclo</SectionTitle>
        {Object.entries(spendByCat).sort(([,a],[,b]) => b-a).map(([c, v]) => {
          const total = Object.values(spendByCat).reduce((s,x)=>s+x,1)
          const pct = Math.round(v/total*100)
          return (
            <div key={c} style={{ display:'flex', alignItems:'center', gap:12, marginBottom:12 }}>
              <span style={{ fontSize:20, width:28 }}>{CAT_EMOJI[c]||'💸'}</span>
              <div style={{ flex:1 }}>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                  <span style={{ fontSize:14, fontWeight:600, color:'var(--text)' }}>{c}</span>
                  <span style={{ fontSize:13, color:'var(--text2)' }}>{eur(v)} · {pct}%</span>
                </div>
                <Bar pct={pct} color='var(--accent)' />
              </div>
            </div>
          )
        })}
        {Object.keys(spendByCat).length === 0 && (
          <div style={{ textAlign:'center', color:'var(--text3)', padding:'20px 0' }}>Sin gastos este ciclo</div>
        )}
      </Card>

      {/* Month comparison */}
      <Card>
        <SectionTitle>Comparativa mensual</SectionTitle>
        {cycles.slice(-3).reverse().map((c, i) => (
          <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                                padding:'10px 0', borderBottom: i<2 ? '1px solid var(--border)' : 'none' }}>
            <span style={{ fontSize:14, color: i===0 ? 'var(--text)' : 'var(--text2)', fontWeight: i===0 ? 700 : 400 }}>
              {c.label} {c.year}
            </span>
            <span style={{ fontSize:15, fontWeight:700, color: i===0 ? 'var(--accent)' : 'var(--text2)' }}>
              {eur(c.spent)}
            </span>
          </div>
        ))}
      </Card>
    </div>
  )
}

// ─── WEALTH TAB ───────────────────────────────────────────────────────────────
function WealthTab({ settings, saveSettings }) {
  const pat   = settings.patrimony  || {}
  const inv   = settings.investments || {}
  const total = Object.values(pat).reduce((s,v)=>s+(v||0),0)
  const totalInv = Object.values(inv).reduce((s,v)=>s+(v||0),0)

  const patLabels = {
    liquidSavings:'💰 Ahorro líquido', amazonShares:'📈 Acciones Amazon',
    pensionChristian:'🏦 Pensión Christian', sp500Oliver:'📊 S&P500 Oliver',
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <h2 style={{ fontSize:22, fontWeight:800, color:'var(--text)' }}>Riqueza familiar</h2>

      <div style={{ background:'var(--hero-bg)', borderRadius:20, padding:'22px', textAlign:'center' }}>
        <div style={{ fontSize:11, letterSpacing:3, color:'var(--accent)', textTransform:'uppercase', marginBottom:8 }}>Patrimonio total</div>
        <div style={{ fontSize:48, fontWeight:900, color:'white', lineHeight:1 }}>{eur(total)}</div>
        <div style={{ fontSize:13, color:'rgba(255,255,255,.4)', marginTop:8 }}>
          {eur(totalInv)}/mes en inversiones
        </div>
      </div>

      <Card>
        <SectionTitle>Activos</SectionTitle>
        {Object.entries(pat).map(([k,v]) => (
          <div key={k} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <span style={{ fontSize:14, color:'var(--text)' }}>{patLabels[k]||k}</span>
            <Editable value={v} onSave={val => saveSettings({ patrimony:{ ...pat,[k]:val }})} />
          </div>
        ))}
        <button onClick={() => {
          const key = prompt('Nombre del activo:')
          if (key) saveSettings({ patrimony:{ ...pat,[key]:0 }})
        }} style={{ background:'var(--surface2)', border:'none', borderRadius:10,
                    padding:'8px 16px', fontSize:13, color:'var(--text2)', cursor:'pointer', marginTop:4 }}>
          + Añadir activo
        </button>
      </Card>

      <Card>
        <SectionTitle>Inversiones mensuales</SectionTitle>
        {Object.entries(inv).map(([k,v]) => (
          <div key={k} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <span style={{ fontSize:14, color:'var(--text)' }}>
              {k==='pensionMonthly' ? '🏦 Pensión' : k==='sp500Monthly' ? '📊 S&P500' : k}
            </span>
            <Editable value={v} onSave={val => saveSettings({ investments:{ ...inv,[k]:val }})} />
          </div>
        ))}
      </Card>
    </div>
  )
}

// ─── FORECAST TAB ─────────────────────────────────────────────────────────────
function ForecastTab({ totalIncome, totalFixed, totalSpent, cycleTxs, cycle }) {
  const { start, end }   = cycleRange(cycle.year, cycle.month)
  const today             = new Date()
  const daysTotal         = Math.round((end-start)/864e5)+1
  const daysElapsed       = Math.max(1, Math.round((today-start)/864e5))
  const daysLeft          = Math.max(0, daysTotal-daysElapsed)
  const dailyAvg          = totalSpent / daysElapsed
  const projected         = Math.round(dailyAvg * daysTotal)
  const projSavings       = totalIncome - totalFixed - projected
  const budgetRemaining   = totalIncome - totalFixed - totalSpent
  const noSpendDays       = daysElapsed - new Set(cycleTxs.map(t=>t.date)).size

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <h2 style={{ fontSize:22, fontWeight:800, color:'var(--text)' }}>Previsión</h2>

      <div style={{ background:'var(--hero-bg)', borderRadius:20, padding:'22px' }}>
        <div style={{ fontSize:11, letterSpacing:3, color:'var(--accent)', textTransform:'uppercase', marginBottom:8 }}>Gasto previsto fin de ciclo</div>
        <div style={{ fontSize:44, fontWeight:900, color:'white', lineHeight:1 }}>{eur(projected)}</div>
        <div style={{ fontSize:13, color:'rgba(255,255,255,.4)', marginTop:6 }}>
          {eur(dailyAvg)}/día · {daysLeft} días restantes
        </div>
      </div>

      <Card>
        <SectionTitle>Resumen del ciclo</SectionTitle>
        {[
          ['Días transcurridos', `${daysElapsed} / ${daysTotal}`],
          ['Días sin gasto', `${noSpendDays} de ${daysElapsed}`],
          ['Gasto diario medio', eur(dailyAvg)+'/día'],
          ['Presupuesto diario restante', daysLeft > 0 ? eur(budgetRemaining/daysLeft)+'/día' : '—'],
        ].map(([label, value]) => (
          <div key={label} style={{ display:'flex', justifyContent:'space-between', padding:'8px 0',
                                    borderBottom:'1px solid var(--border)' }}>
            <span style={{ fontSize:13, color:'var(--text2)' }}>{label}</span>
            <span style={{ fontSize:14, fontWeight:600, color:'var(--text)' }}>{value}</span>
          </div>
        ))}
        <div style={{ display:'flex', justifyContent:'space-between', padding:'12px 0 0' }}>
          <span style={{ fontSize:15, fontWeight:700, color:'var(--text)' }}>Ahorro previsto</span>
          <span style={{ fontSize:18, fontWeight:800,
                         color: projSavings>=0 ? 'var(--good)' : 'var(--bad)' }}>
            {eur(projSavings)}
          </span>
        </div>
      </Card>

      <Card>
        <SectionTitle>Cálculo final</SectionTitle>
        {[
          ['Ingresos ciclo', eur(totalIncome)],
          ['Facturas fijas', '– '+eur(totalFixed)],
          ['Gasto variable (actual)', '– '+eur(totalSpent)],
          ['Gasto variable (previsto)', '– '+eur(projected)],
        ].map(([l, v]) => (
          <div key={l} style={{ display:'flex', justifyContent:'space-between', padding:'8px 0',
                                borderBottom:'1px solid var(--border)' }}>
            <span style={{ fontSize:13, color:'var(--text2)' }}>{l}</span>
            <span style={{ fontSize:13, fontWeight:600, color:'var(--text)' }}>{v}</span>
          </div>
        ))}
        <div style={{ display:'flex', justifyContent:'space-between', padding:'12px 0 0' }}>
          <span style={{ fontSize:14, fontWeight:700, color:'var(--text)' }}>Disponible ahora</span>
          <span style={{ fontSize:17, fontWeight:800,
                         color: budgetRemaining>=0 ? 'var(--good)' : 'var(--bad)' }}>
            {eur(budgetRemaining)}
          </span>
        </div>
      </Card>
    </div>
  )
}

// ─── MOVES TAB ────────────────────────────────────────────────────────────────
function MovesTab({ cycleTxs, allTxs, settings, onAddTx, onDeleteTx }) {
  const [addOpen, setAddOpen] = useState(false)
  const [filter,  setFilter]  = useState('all')
  const sorted   = [...cycleTxs].sort((a,b) => new Date(b.date)-new Date(a.date))
  const cats     = [...new Set(sorted.map(t => t.category))]
  const filtered = filter === 'all' ? sorted : sorted.filter(t => t.category === filter)
  const total    = filtered.reduce((s,t) => s+(t.amount||0), 0)

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div>
          <h2 style={{ fontSize:22, fontWeight:800, color:'var(--text)' }}>Movimientos</h2>
          <div style={{ fontSize:13, color:'var(--text3)', marginTop:2 }}>
            {filtered.length} gastos · {eur(total)}
          </div>
        </div>
        <button onClick={() => setAddOpen(true)} style={{
          background:'var(--accent)', color:'white', border:'none', borderRadius:12,
          padding:'10px 18px', fontWeight:700, cursor:'pointer', fontSize:14,
        }}>+ Añadir</button>
      </div>

      {/* Chips */}
      <div style={{ display:'flex', gap:8, overflowX:'auto', paddingBottom:4 }}>
        {['all', ...cats].map(c => (
          <button key={c} onClick={() => setFilter(c)} style={{
            background: filter===c ? 'var(--accent)' : 'var(--surface)',
            color: filter===c ? 'white' : 'var(--text2)',
            border: '1.5px solid '+(filter===c ? 'var(--accent)' : 'var(--border)'),
            borderRadius:20, padding:'6px 14px', fontSize:13, cursor:'pointer',
            whiteSpace:'nowrap', fontWeight: filter===c ? 700 : 400,
          }}>
            {c === 'all' ? 'Todos' : (CAT_EMOJI[c]||'')+' '+c}
          </button>
        ))}
      </div>

      {filtered.length === 0
        ? <div style={{ textAlign:'center', padding:40, color:'var(--text3)', fontSize:15 }}>Sin gastos este ciclo</div>
        : filtered.map(t => <TxRow key={t.id} t={t} onDelete={onDeleteTx} detailed />)
      }

      {addOpen && <AddModal settings={settings} onAdd={onAddTx} onClose={() => setAddOpen(false)} />}
    </div>
  )
}

// ─── EXPORT TAB ───────────────────────────────────────────────────────────────
function ExportTab({ allTxs, cycle }) {
  const [expCycle, setExpCycle] = useState(cycle)

  const exportCsv = () => {
    const txs = allTxs.filter(t => t.date && inCycle(t.date, expCycle.year, expCycle.month))
    if (txs.length === 0) { alert('Sin movimientos para este ciclo'); return }
    const header = 'Fecha,Categoría,Descripción,Importe\n'
    const rows   = txs
      .sort((a,b) => new Date(a.date)-new Date(b.date))
      .map(t => `${t.date},${t.category},"${t.description||''}",${t.amount}`)
      .join('\n')
    const blob = new Blob([header+rows], { type:'text/csv;charset=utf-8;' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url
    a.download = `kilgosca-${MONTHS[expCycle.month-1].toLowerCase()}-${expCycle.year}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const txs = allTxs.filter(t => t.date && inCycle(t.date, expCycle.year, expCycle.month))
  const total = txs.reduce((s,t) => s+(t.amount||0), 0)

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <h2 style={{ fontSize:22, fontWeight:800, color:'var(--text)' }}>Exportar</h2>

      <Card>
        <SectionTitle>Seleccionar ciclo</SectionTitle>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <button onClick={() => setExpCycle(c => c.month===1 ? {year:c.year-1,month:12} : {year:c.year,month:c.month-1})}
            style={navBtn}>‹</button>
          <span style={{ fontSize:18, fontWeight:700, color:'var(--text)' }}>
            {MONTHS[expCycle.month-1]} {expCycle.year}
          </span>
          <button onClick={() => setExpCycle(c => c.month===12 ? {year:c.year+1,month:1} : {year:c.year,month:c.month+1})}
            style={navBtn}>›</button>
        </div>
        <div style={{ textAlign:'center', marginTop:12, fontSize:13, color:'var(--text3)' }}>
          {txs.length} movimientos · {eur(total)} total
        </div>
      </Card>

      <button onClick={exportCsv} style={{
        background:'var(--accent)', color:'white', border:'none',
        borderRadius:14, padding:18, fontSize:16, fontWeight:700, cursor:'pointer',
        display:'flex', alignItems:'center', justifyContent:'center', gap:8,
      }}>
        📥 Descargar CSV
      </button>

      {txs.length > 0 && (
        <Card>
          <SectionTitle>Vista previa</SectionTitle>
          {txs.sort((a,b)=>new Date(b.date)-new Date(a.date)).map(t => (
            <TxRow key={t.id} t={t} onDelete={null} detailed />
          ))}
        </Card>
      )}
    </div>
  )
}

// ─── CONFIG TAB ───────────────────────────────────────────────────────────────
function ConfigTab({ settings, saveSettings, darkMode, setDarkMode }) {
  const [newCat,      setNewCat]      = useState('')
  const [fixLabel,    setFixLabel]    = useState('')
  const [fixAmt,      setFixAmt]      = useState('')
  const [familyName,  setFamilyName]  = useState(settings.familyName || 'Kilgosca')

  const upBudget  = (c, v) => saveSettings({ budgets:{ ...settings.budgets,[c]:v }})
  const upFixed   = (id,v) => saveSettings({ fixed: settings.fixed.map(f => f.id===id ? {...f,amount:v} : f) })
  const delFixed  = id => saveSettings({ fixed: settings.fixed.filter(f => f.id!==id) })
  const addFixed  = () => {
    if (!fixLabel) return
    saveSettings({ fixed:[...settings.fixed,{ id:'f'+Date.now(), label:fixLabel, amount:parseFloat(fixAmt)||0 }] })
    setFixLabel(''); setFixAmt('')
  }
  const addCat = () => {
    if (!newCat.trim()) return
    saveSettings({ budgets:{ ...settings.budgets,[newCat.trim()]:0 }})
    setNewCat('')
  }
  const saveName = () => saveSettings({ familyName })

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <h2 style={{ fontSize:22, fontWeight:800, color:'var(--text)' }}>Configuración</h2>

      {/* Appearance */}
      <Card>
        <SectionTitle>Apariencia</SectionTitle>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
          <span style={{ fontSize:14, color:'var(--text)' }}>🌙 Modo oscuro</span>
          <button onClick={() => setDarkMode(!darkMode)} style={{
            width:52, height:28, borderRadius:14, border:'none', cursor:'pointer',
            background: darkMode ? 'var(--accent)' : 'var(--border)',
            position:'relative', transition:'background .3s',
          }}>
            <div style={{
              position:'absolute', top:4, left: darkMode ? 26 : 4, width:20, height:20,
              borderRadius:'50%', background:'white', transition:'left .3s',
              boxShadow:'0 1px 4px rgba(0,0,0,.2)',
            }} />
          </button>
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <span style={{ fontSize:14, color:'var(--text)' }}>👨‍👩‍👦 Nombre familia</span>
          <div style={{ display:'flex', gap:8 }}>
            <input value={familyName} onChange={e=>setFamilyName(e.target.value)}
              style={{ ...inpS, width:120, padding:'6px 10px', fontSize:14 }} />
            <button onClick={saveName} style={{ background:'var(--accent)', color:'white', border:'none',
                                                borderRadius:8, padding:'6px 12px', cursor:'pointer', fontSize:13, fontWeight:700 }}>OK</button>
          </div>
        </div>
      </Card>

      {/* Salaries */}
      <Card>
        <SectionTitle>Sueldos y objetivos</SectionTitle>
        {Object.entries(settings.salaries).map(([p,v]) => (
          <div key={p} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <span style={{ fontSize:15, fontWeight:600, color:'var(--text)' }}>{p}</span>
            <Editable value={v} onSave={val => saveSettings({ salaries:{...settings.salaries,[p]:val }})} />
          </div>
        ))}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                      borderTop:'1px solid var(--border)', paddingTop:12 }}>
          <span style={{ fontSize:14, color:'var(--text2)' }}>🎯 Meta de ahorro</span>
          <Editable value={settings.savingsGoal} onSave={val => saveSettings({ savingsGoal:val })} />
        </div>
      </Card>

      {/* Budgets */}
      <Card>
        <SectionTitle>Presupuestos variables</SectionTitle>
        {Object.entries(settings.budgets).map(([c,v]) => (
          <div key={c} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <span style={{ fontSize:14, color:'var(--text)' }}>{CAT_EMOJI[c]||'💸'} {c}</span>
            <Editable value={v} onSave={val => upBudget(c,val)} />
          </div>
        ))}
        <div style={{ display:'flex', gap:8, marginTop:12, paddingTop:12, borderTop:'1px solid var(--border)' }}>
          <input value={newCat} onChange={e=>setNewCat(e.target.value)}
            onKeyDown={e=>e.key==='Enter'&&addCat()}
            placeholder="Nueva categoría..." style={{ ...inpS, flex:1, padding:'8px 12px', fontSize:14 }} />
          <button onClick={addCat} style={{ background:'var(--accent)', border:'none', borderRadius:10,
                                             padding:'8px 16px', fontWeight:700, cursor:'pointer', color:'white', fontSize:14 }}>+</button>
        </div>
      </Card>

      {/* Fixed bills */}
      <Card>
        <SectionTitle>Facturas fijas</SectionTitle>
        {settings.fixed.map(f => (
          <div key={f.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <span style={{ fontSize:14, color:'var(--text)', flex:1 }}>{f.label}</span>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <Editable value={f.amount} onSave={val => upFixed(f.id,val)} />
              <button onClick={() => delFixed(f.id)}
                style={{ background:'none', border:'none', cursor:'pointer', color:'var(--bad)', fontSize:16, padding:'2px 4px' }}>✕</button>
            </div>
          </div>
        ))}
        <div style={{ display:'flex', gap:8, marginTop:12, paddingTop:12, borderTop:'1px solid var(--border)' }}>
          <input value={fixLabel} onChange={e=>setFixLabel(e.target.value)}
            placeholder="Nombre..." style={{ ...inpS, flex:2, padding:'8px 12px', fontSize:14 }} />
          <input value={fixAmt} onChange={e=>setFixAmt(e.target.value)}
            type="number" placeholder="€"
            style={{ ...inpS, flex:1, padding:'8px 12px', fontSize:14 }} />
          <button onClick={addFixed} style={{ background:'var(--accent)', border:'none', borderRadius:10,
                                               padding:'8px 14px', fontWeight:700, cursor:'pointer', color:'white', fontSize:14 }}>+</button>
        </div>
      </Card>
    </div>
  )
}

// ─── TxRow ────────────────────────────────────────────────────────────────────
function TxRow({ t, onDelete, detailed }) {
  const fmtDate = d => new Date(d+'T00:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'})
  return (
    <div style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 0',
                  borderBottom:'1px solid var(--border)' }}>
      <div style={{ width:38, height:38, borderRadius:10, background:'var(--surface2)',
                    display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>
        {CAT_EMOJI[t.category]||'💸'}
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:14, fontWeight:600, color:'var(--text)',
                      whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
          {t.description || t.category}
        </div>
        <div style={{ fontSize:12, color:'var(--text3)', marginTop:2 }}>
          {t.category}{detailed && ` · ${fmtDate(t.date)}`}
        </div>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
        <span style={{ fontSize:15, fontWeight:800, color:'var(--text)' }}>–{eur(t.amount)}</span>
        {onDelete && (
          <button onClick={() => onDelete(t.id)}
            style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text3)',
                     fontSize:16, padding:'2px 4px', lineHeight:1 }}>🗑</button>
        )}
      </div>
    </div>
  )
}

const navBtn = { background:'var(--surface2)', border:'none', borderRadius:10, padding:'8px 16px',
                 cursor:'pointer', fontSize:20, color:'var(--text)', lineHeight:1 }

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user,     setUser]    = useState(null)
  const [loading,  setLoading] = useState(true)
  const [settings, setSettings]= useState(DEFAULT_SETTINGS)
  const [allTxs,   setAllTxs]  = useState([])
  const [tab,      setTab]     = useState('home')
  const [cycle,    setCycle]   = useState(currentCycle())
  const [synced,   setSynced]  = useState(false)
  const [darkMode, setDarkMode]= useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)

  // Apply dark mode
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  // Auth
  useEffect(() => onAuthStateChanged(auth, u => {
    if (u) setUser(u)
    else signInAnonymously(auth)
  }), [])

  // Settings
  useEffect(() => {
    if (!user) return
    return onSnapshot(doc(db,'config','settings'), snap => {
      if (snap.exists()) setSettings(s => ({ ...DEFAULT_SETTINGS, ...snap.data() }))
      setSynced(true); setLoading(false)
    }, () => setLoading(false))
  }, [user])

  // Transactions
  useEffect(() => {
    if (!user) return
    return onSnapshot(
      query(collection(db,'transactions'), orderBy('timestamp','desc')),
      snap => setAllTxs(snap.docs.map(d => ({ id:d.id, ...d.data() })))
    )
  }, [user])

  const saveSettings = useCallback(async updates => {
    const next = { ...settings, ...updates }
    setSettings(next)
    await setDoc(doc(db,'config','settings'), next, { merge:true })
  }, [settings])

  const addTx = useCallback(async tx =>
    addDoc(collection(db,'transactions'), { ...tx, timestamp:serverTimestamp() }), [])

  const delTx = useCallback(async id => deleteDoc(doc(db,'transactions',id)), [])

  // Cycle derivations
  const cycleTxs = useMemo(
    () => allTxs.filter(t => t.date && inCycle(t.date, cycle.year, cycle.month)),
    [allTxs, cycle]
  )
  const spendByCat = useMemo(() => {
    const r = {}
    cycleTxs.forEach(t => { r[t.category] = (r[t.category]||0) + (t.amount||0) })
    return r
  }, [cycleTxs])

  const totalSpent  = Object.values(spendByCat).reduce((s,v)=>s+v,0)
  const fixKey      = `${cycle.year}-${cycle.month-1}`
  const fxOvr       = settings.fixedOverrides?.[fixKey] || {}
  const totalFixed  = (settings.fixed||[]).reduce((s,f)=>s+(fxOvr[f.id]??f.amount),0)
  const salIdx      = Math.max(0, Math.min(cycle.month-2, 11))
  const salary1     = settings.annualData?.salaryChristian?.[salIdx] ?? settings.salaries?.Christian ?? 0
  const salary2     = settings.annualData?.salaryAdriana?.[salIdx]   ?? settings.salaries?.Adriana   ?? 0
  const totalIncome = salary1 + salary2
  const available   = totalIncome - totalFixed - totalSpent

  const prevCycle = () => setCycle(c => c.month===1 ? {year:c.year-1,month:12} : {year:c.year,month:c.month-1})
  const nextCycle = () => setCycle(c => c.month===12 ? {year:c.year+1,month:1} : {year:c.year,month:c.month+1})

  const NAV = [
    { id:'home',     icon:'🏠', label:'Inicio'     },
    { id:'analysis', icon:'📈', label:'Análisis'   },
    { id:'wealth',   icon:'💎', label:'Riqueza'    },
    { id:'forecast', icon:'📅', label:'Previsión'  },
    { id:'moves',    icon:'↕️',  label:'Gastos'     },
    { id:'export',   icon:'📤', label:'Exportar'   },
    { id:'config',   icon:'⚙️', label:'Config'     },
  ]

  if (loading) return (
    <div style={{ display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center',
                  height:'100vh', background:'#0F172A', gap:12 }}>
      <div style={{ fontSize:44 }}>💰</div>
      <div style={{ color:#0D9488', fontSize:13, letterSpacing:3, fontFamily:'system-ui',
                    fontWeight:700, textTransform:'uppercase' }}>Kilgosca Finance</div>
      <div style={{ color:'rgba(255,255,255,.3)', fontSize:12, marginTop:8 }}>Cargando…</div>
    </div>
  )

  const { start, end } = cycleRange(cycle.year, cycle.month)
  const familyName     = settings.familyName || 'Kilgosca'

  return (
    <>
      <style>{a
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --bg: #F8FAFC; --surface: #FFFFFF; --surface2: #F1F5F9;
          --text: #0F172A; --text2: #64748B; --text3: #94A3B8;
          --border: #E2E8F0; --hero-bg: #0F172A; --hero-text: #FFFFFF;
          --accent: #0D9488; --good: #10B981; --bad: #EF4444; --warn: #F59E0B;
        }
        [data-theme="dark"] {
          --bg: #0F172A; --surface: #1E293B; --surface2: #334155;
          --text: #F1F5F9; --text2: #94A3B8; --text3: #64748B;
          --border: #334155; --hero-bg: #1E293B;
        }
        body { background: var(--bg); font-family: 'Inter', system-ui, -apple-system, sans-serif;
               -webkit-font-smoothing: antialiased; color: var(--text); }
        input, select { color: var(--text); }
        input:focus, select:focus { outline: 2px solid var(--accent) !important; border-color: var(--accent) !important; }
        button:active { opacity: .8; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }

        /* Desktop sidebar layout */
        @media (min-width: 768px) {
          .app-layout { display: grid !important; grid-template-columns: 240px 1fr !important;
                         grid-template-rows: auto 1fr !important; }
          .app-header { grid-column: 1 / -1; }
          .app-sidebar { display: flex !important; }
          .app-bottom-nav { display: none !important; }
          .app-main { padding: 24px !important; max-width: 720px !important; }
        }
      `}</style>

      <div className="app-layout" style={{ minHeight:'100vh', display:'block' }}>

        {/* Header */}
        <header className="app-header" style={{ background:'var(--hero-bg)', color:'white',
                                                 padding:'14px 20px 0', position:'sticky', top:0, zIndex:50 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
            <div>
              <div style={{ fontSize:11, color:'var(--accent)', letterSpacing:3, fontWeight:700,
                             textTransform:'uppercase' }}>{greeting()}</div>
              <div style={{ fontSize:22, fontWeight:900, marginTop:2 }}>Familia {familyName}</div>
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:12 }}>
              <button onClick={() => setDarkMode(!darkMode)} style={{
                background:'rgba(255,255,255,.1)', border:'none', borderRadius:20,
                padding:'6px 12px', cursor:'pointer', color:'white', fontSize:13 }}>
                {darkMode ? '☀️' : '🌙'}
              </button>
              <div style={{ fontSize:11, color: synced ? '#4ADE80' : '#FCD34D',
                            display:'flex', alignItems:'center', gap:4 }}>
                <span style={{ fontSize:8 }}>●</span>
                {synced ? 'Sync' : '…'}
              </div>
            </div>
          </div>

          {/* Cycle nav */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
                        paddingBottom:14, maxWidth:520 }}>
            <button onClick={prevCycle} style={{ background:'rgba(255,255,255,.1)', border:'none',
              color:'white', borderRadius:10, padding:'6px 14px', cursor:'pointer', fontSize:18 }}>‹</button>
            <div style={{ textAlign:'center' }}>
              <div style={{ fontWeight:700, fontSize:16 }}>{MONTHS[cycle.month-1]} {cycle.year}</div>
              <div style={{ fontSize:11, color:'rgba(255,255,255,.4)', marginTop:1 }}>
                {start.getDate()} {MONTHS[start.getMonth()].slice(0,3)} → {end.getDate()} {MONTHS[end.getMonth()].slice(0,3)}
              </div>
            </div>
            <button onClick={nextCycle} style={{ background:'rgba(255,255,255,.1)', border:'none',
              color:'white', borderRadius:10, padding:'6px 14px', cursor:'pointer', fontSize:18 }}>›</button>
          </header>

        {/* Sidebar (desktop) */}
        <nav className="app-sidebar" style={{ display:'none', flexDirection:'column', padding:'20px 12px',
                                               background:'var(--surface)', borderRight:'1px solid var(--border)' }}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => setTab(n.id)} style={{
              display:'flex', alignItems:'center', gap:12, padding:'12px 16px', borderRadius:12,
              border:'none', cursor:'pointer', fontSize:15, fontWeight: tab===n.id ? 700 : 400,
              background: tab===n.id ? 'var(--surface2)' : 'transparent',
              color: tab===n.id ? 'var(--accent)' : 'var(--text2)',
              marginBottom:4, textAlign:'left',
            }}>
              <span style={{ fontSize:20 }}>{n.icon}</span>{n.label}
            </button>
          ))}
        </nav>

        {/* Main content */}
        <main className="app-main" style={{ padding:'14px 14px', paddingBottom:84, maxWidth:520, margin:'0 auto' }}>
          {tab==='home'     && <HomeTab settings={settings} cycle={cycle} cycleTxs={cycleTxs} spendByCat={spendByCat} totalSpent={totalSpent} totalFixed={totalFixed} totalIncome={totalIncome} salary1={salary1} salary2={salary2} available={available} onAddTx={addTx} onDeleteTx={delTx} />}
          {tab==='analysis' && <AnalysisTab settings={settings} allTxs={allTxs} cycle={cycle} />}
          {tab==='wealth'   && <WealthTab settings={settings} saveSettings={saveSettings} />}
          {tab==='forecast' && <ForecastTab totalIncome={totalIncome} totalFixed={totalFixed} totalSpent={totalSpent} cycleTxs={cycleTxs} cycle={cycle} />}
          {tab==='moves'    && <MovesTab cycleTxs={cycleTxs} allTxs={allTxs} settings={settings} onAddTx={addTx} onDeleteTx={delTx} />}
          {tab==='export'   && <ExportTab allTxs={allTxs} cycle={cycle} />}
          {tab==='config'   && <ConfigTab settings={settings} saveSettings={saveSettings} darkMode={darkMode} setDarkMode={setDarkMode} />}
        </main>

        {/* Bottom nav (mobile) */}
        <nav className="app-bottom-nav" style={{
          position:'fixed', bottom:0, left:0, right:0, background:'var(--hero-bg)',
          display:'flex', justifyContent:'space-around', padding:'6px 0 env(safe-area-inset-bottom,10px)',
          borderTop:'1px solid rgba(255,255,255,.08)', zIndex:50,
        }}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => setTab(n.id)} style={{
              background:'none', border:'none', cursor:'pointer',
              display:'flex', flexDirection:'column', alignItems:'center', gap:2,
              padding:'4px 6px', flex:1,
              color: tab===n.id ? 'var(--accent)' : 'rgba(255,255,255,.35)',
            }}>
              <span style={{ fontSize:20 }}>{n.icon}</span>
              <span style={{ fontSize:9, fontWeight: tab===n.id ? 700 : 400, letterSpacing:.5 }}>{n.label}</span>
            </button>
          ))}
        </nav>

      </div>
    </>
  )
}
>

      </div>
