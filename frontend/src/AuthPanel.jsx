import { useEffect, useState } from 'react'

const box = { background:'rgba(127,127,127,0.08)', border:'1px solid rgba(127,127,127,0.25)', borderRadius:16, padding:16, margin:'16px 0' }
const input = { padding:'10px 12px', borderRadius:10, border:'1px solid rgba(127,127,127,0.4)', background:'transparent', color:'inherit', minWidth:180 }
const btn = { padding:'10px 16px', borderRadius:10, border:'none', cursor:'pointer', fontWeight:600 }

export default function AuthPanel({ api }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tt_user') || 'null') } catch { return null }
  })

  useEffect(() => {
    const token = localStorage.getItem('tt_token')
    if (!token) return
    fetch(api + '/auth/me', { headers:{ Authorization:'Bearer ' + token } })
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(me => setUser(u => u || me))
      .catch(() => { localStorage.removeItem('tt_token'); localStorage.removeItem('tt_user'); setUser(null) })
  }, [api])

  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try {
      const r = await fetch(api + '/auth/' + mode, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify(mode === 'register' ? { name, email, password } : { email, password })
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(data.error || 'Something went wrong')
      localStorage.setItem('tt_token', data.token)
      localStorage.setItem('tt_user', JSON.stringify(data.user))
      setUser(data.user); setPassword(''); window.dispatchEvent(new Event('tt-auth'))
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  function logout() {
    localStorage.removeItem('tt_token'); localStorage.removeItem('tt_user'); setUser(null); window.dispatchEvent(new Event('tt-auth'))
  }

  if (user) return (
    <section style={box}>
      <strong>Signed in as {user.name || user.email}</strong>
      <span style={{opacity:0.75}}> ({user.email})</span>
      <button style={{...btn, marginLeft:12}} onClick={logout}>Logout</button>
    </section>
  )

  return (
    <section style={box}>
      <strong>{mode === 'login' ? 'Welcome back' : 'Create your account'}</strong>
      <form onSubmit={submit} style={{display:'flex', flexWrap:'wrap', gap:10, marginTop:12}}>
        {mode === 'register' && <input style={input} placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />}
        <input style={input} type="email" required placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input style={input} type="password" required minLength={6} placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} />
        <button style={btn} disabled={busy}>{busy ? 'Please wait…' : (mode === 'login' ? 'Login' : 'Register')}</button>
      </form>
      {error && <p style={{color:'#e5484d', margin:'10px 0 0'}}>{error}</p>}
      <p style={{margin:'10px 0 0', opacity:0.85}}>
        {mode === 'login' ? 'New here? ' : 'Already have an account? '}
        <button style={{background:'none',border:'none',color:'inherit',cursor:'pointer',fontWeight:700,padding:0}}
          onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
          {mode === 'login' ? 'Create account' : 'Login'}
        </button>
      </p>
    </section>
  )
}
