import { useState } from 'react'
export default function AdminPanel({api}){
  if(!new URLSearchParams(location.search).has('admin')) return null
  const [open,setOpen]=useState(false)
  const [key,setKey]=useState('')
  const [reference,setReference]=useState('')
  const [msg,setMsg]=useState('')
  async function activate(){
    setMsg('Activating...')
    try{
      const r=await fetch(`${api}/billing/confirm`,{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Key':key},body:JSON.stringify({reference:reference.trim()})})
      const d=await r.json().catch(()=>({}))
      setMsg(r.ok?`Activated ${d.reference}. User refresh Account page.`:(d.error||'Failed'))
    }catch{setMsg('Network error. Backend running?')}
  }
  return <section className="card">
    <h2>Admin Activate Plan</h2>
    <p>Owner only. Check Easypaisa money received first.</p>
    {!open ? <button onClick={()=>setOpen(true)}>Open admin</button> : <>
      <label>Admin key <input type="password" value={key} onChange={e=>setKey(e.target.value)} placeholder="ADMIN_KEY from .env" /></label>
      <label>TT reference <input value={reference} onChange={e=>setReference(e.target.value)} placeholder="TT-XXXXXXXX" /></label>
      <button onClick={activate} disabled={!key||!reference}>Activate plan 30 days</button>
      {msg && <p>{msg}</p>}
    </>}
  </section>
}
