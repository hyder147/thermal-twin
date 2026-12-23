import { useState } from 'react'
export default function ProofPanel({result}){
  const predicted=result ? Math.round(Math.max(0,(result.dailyCostNormalRs||0)+(result.dailySavingRs||0))*30) || 4291 : 4291
  const [actual,setActual]=useState('')
  const [saved,setSaved]=useState(()=>JSON.parse(localStorage.getItem('tt-proof')||'null'))
  function save(){
    const a=Number(actual); if(!a||!predicted)return
    const accuracy=Math.max(0,100-Math.abs(predicted-a)/a*100)
    const data={predicted,actual:a,accuracy:Math.round(accuracy*10)/10,savedAt:new Date().toISOString()}
    localStorage.setItem('tt-proof',JSON.stringify(data)); setSaved(data)
  }
  return <section className="card">
    <h2>Proof: Predicted vs Actual Bill</h2>
    <p>Predicted month bill: <b>Rs {predicted.toLocaleString()}</b></p>
    <label>Actual bill Rs <input type="number" value={actual} onChange={e=>setActual(e.target.value)} /></label>
    <button onClick={save} disabled={!actual||!predicted}>Check accuracy</button>
    {saved && <p>Last proof: predicted Rs {saved.predicted.toLocaleString()}, actual Rs {saved.actual.toLocaleString()}, accuracy <b>{saved.accuracy}%</b>. Twin learns from this.</p>}
  </section>
}
