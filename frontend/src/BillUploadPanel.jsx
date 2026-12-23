import { useState } from 'react'
export default function BillUploadPanel(){
  const [img,setImg]=useState('')
  const [text,setText]=useState('')
  const [units,setUnits]=useState('')
  const [amount,setAmount]=useState('')
  const [msg,setMsg]=useState('')
  async function onFile(e){
    const f=e.target.files?.[0]; if(!f)return
    setImg(URL.createObjectURL(f)); setMsg('Reading bill photo...')
    try{
      if('TextDetector' in window){
        const bmp=await createImageBitmap(f)
        const det=new window.TextDetector()
        const res=await det.detect(bmp)
        const t=res.map(r=>r.rawValue).join(' ')
        setText(t)
        const u=t.match(/(\d{2,5})\s*(kwh|units?)/i); if(u)setUnits(u[1])
        const a=t.match(/(?:rs\.?|pkr)\s*([\d,]{3,})/i); if(a)setAmount(a[1].replaceAll(',',''))
        setMsg('Check numbers below, fix if wrong, then save.')
      }else{
        setMsg('Auto-read not supported in this browser. Type units and amount from bill.')
      }
    }catch{ setMsg('Could not auto-read. Type units and amount from bill.') }
  }
  function save(){
    const data={units:Number(units),amount:Number(amount),rate:units?Number(amount)/Number(units):0,savedAt:new Date().toISOString()}
    localStorage.setItem('tt-last-bill',JSON.stringify(data))
    setMsg(`Saved. Your real rate is about Rs ${data.rate.toFixed(2)} per unit.`)
  }
  return <section className="card">
    <h2>Upload Electricity Bill</h2>
    <p>Photo of bill. No typing if auto-read works. You confirm numbers.</p>
    <input type="file" accept="image/*" onChange={onFile} />
    {img && <img src={img} alt="Bill preview" style={{maxWidth:'100%',borderRadius:16,marginTop:12}} />}
    {msg && <p>{msg}</p>}
    <div style={{display:'grid',gap:10,marginTop:12}}>
      <label>Units used <input type="number" value={units} onChange={e=>setUnits(e.target.value)} /></label>
      <label>Bill amount Rs <input type="number" value={amount} onChange={e=>setAmount(e.target.value)} /></label>
      <button onClick={save} disabled={!units||!amount}>Save bill and calculate my rate</button>
    </div>
    {text && <details><summary>Text found in photo</summary><p>{text.slice(0,800)}</p></details>}
  </section>
}
