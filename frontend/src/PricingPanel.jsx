import { useCallback, useEffect, useState } from 'react'

const PLANS = [
  { id:'free', name:'Free Twin Report', price:'Rs 0', features:'Simulator, satellite roof estimate, daily plan' },
  { id:'household', name:'Household', price:'Rs 999/mo', features:'Daily plan, bill predictor, comfort score, rooms & devices' },
  { id:'pro_solar', name:'Pro Solar', price:'Rs 1,499/mo', features:'Inverter connect, alerts, calibration proof, priority support' },
]
const card = { background:'rgba(127,127,127,0.08)', border:'1px solid rgba(127,127,127,0.25)', borderRadius:16, padding:16, flex:'1 1 200px' }
const btn = { padding:'10px 16px', borderRadius:10, border:'none', cursor:'pointer', fontWeight:600, marginTop:12 }

export default function PricingPanel({ api }) {
  const [current, setCurrent] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState('')

  const load = useCallback(() => {
    const token = localStorage.getItem('tt_token')
    if (!token) { setCurrent(null); return }
    fetch(api + '/billing/me', { headers:{ Authorization:'Bearer ' + token } })
      .then(r => r.ok ? r.json() : null).then(setCurrent).catch(() => setCurrent(null))
  }, [api])

  useEffect(() => {
    load()
    window.addEventListener('tt-auth', load)
    return () => window.removeEventListener('tt-auth', load)
  }, [load])

  async function upgrade(plan) {
    const token = localStorage.getItem('tt_token')
    if (!token) { setMsg('Login or create an account above first, then choose your plan.'); return }
    setBusy(plan); setMsg('')
    try {
      const r = await fetch(api + '/billing/checkout', {
        method:'POST',
        headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + token },
        body: JSON.stringify({ plan })
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(data.error || 'Checkout failed')
      setCurrent(data)
      setMsg(data.instructions || ('Reference ' + data.reference + ' - plan activates after payment confirmation.'))
    } catch (e) { setMsg(e.message) } finally { setBusy('') }
  }

  return (
    <section style={{margin:'16px 0'}}>
      <h2>Plans</h2>
      {current && <p>Your plan: <strong>{current.plan}</strong> ({current.status})
        {current.reference ? ' · Reference ' + current.reference : ''}
        {current.expiresAt ? ' · Expires ' + String(current.expiresAt).slice(0,10) : ''}</p>}
      <div style={{display:'flex', flexWrap:'wrap', gap:12}}>
        {PLANS.map(p => (
          <div key={p.id} style={card}>
            <small>{p.name}</small>
            <h3 style={{margin:'6px 0'}}>{p.price}</h3>
            <p style={{opacity:0.85, margin:0}}>{p.features}</p>
            {p.id !== 'free' && (
              <button style={btn} disabled={busy === p.id || (current && current.plan === p.id && current.status === 'active')}
                onClick={() => upgrade(p.id)}>
                {current && current.plan === p.id
                  ? (current.status === 'active' ? 'Current plan' : 'Payment pending')
                  : (busy === p.id ? 'Please wait…' : 'Upgrade')}
              </button>
            )}
          </div>
        ))}
      </div>
      {msg && <p style={{marginTop:12}}>{msg}</p>}
    </section>
  )
}
