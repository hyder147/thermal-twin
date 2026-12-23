import { useEffect, useState } from 'react'
import House3D from './House3D'

const DEVICES = [
  { name:'Lounge AC', room:'Lounge', watts:1500, hrs:8, x:23, y:58 },
  { name:'Master Bed AC', room:'Master Bedroom', watts:1480, hrs:8, x:31, y:36 },
  { name:'Kitchen Microwave', room:'Kitchen', watts:1200, hrs:0.5, x:57, y:65 },
  { name:'Water Pump', room:'Utility', watts:750, hrs:1, x:76, y:72 },
  { name:'Fridge', room:'Kitchen', watts:180, hrs:12, x:50, y:69 },
  { name:'TV + Router', room:'Lounge', watts:250, hrs:6, x:25, y:66 },
  { name:'Study PC', room:'Study', watts:380, hrs:6, x:67, y:44 },
]
const ROOM_POS = {
  'Master Bedroom':[35,47], 'Study':[66,50], 'Lounge':[30,76], 'Kitchen':[61,80], 'Utility':[78,78]
}
export default function LivingTwin({ result, mode, form }) {
  const [hour,setHour]=useState(19); const [playing,setPlaying]=useState(false); const [off,setOff]=useState({})
  useEffect(()=>{ if(!playing)return; const id=setInterval(()=>setHour(h=>(h+1)%24),600); return()=>clearInterval(id)},[playing])
  const h=result?.hours?.[hour]; if(!h) return null
  const peak=hour>=18&&hour<22
  const rate=peak?(form?.peakRate||46.85):(form?.offPeakRate||34.53)
  const heat=Math.max(.3,Math.min(1.15,((h.outdoorC||30)-18)/20))
  const devices=DEVICES.map(d=>({...d, live:off[d.name]?0:Math.round(d.watts*(d.name.includes('AC')?heat:1))}))
  const rooms=Object.keys(ROOM_POS).map(name=>{
    const watts=devices.filter(d=>d.room===name).reduce((a,d)=>a+d.live,0)
    const rsMo=devices.filter(d=>d.room===name).reduce((a,d)=>a+d.live/1000*rate*d.hrs*30,0)
    return {name,watts,rsMo:Math.round(rsMo)}
  }).sort((a,b)=>b.watts-a.watts)
  const homeKw=devices.reduce((a,d)=>a+d.live,0)/1000
  const solarKw=mode==='none'?0:Math.max(0,h.solarKwh||0)
  const batteryKw=mode==='hybrid'?Math.min(homeKw,Math.max(0,homeKw-solarKw)*.6):0
  const gridKw=Math.max(0,homeKw-solarKw-batteryKw)
  const batteryPct=mode==='hybrid'?Math.min(98,Math.max(12,35+solarKw*20-Math.max(0,hour-17)*10)):0
  const total=Math.max(.01,solarKw+batteryKw+gridKw), pct=v=>Math.round(v/total*100)
  const saved=DEVICES.filter(d=>off[d.name]).reduce((a,d)=>a+d.watts/1000*rate*d.hrs*30,0)
  const toggle=n=>setOff({...off,[n]:!off[n]})
  const flow=(d,color,w=3,op=.9)=>(<path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray="2 7" opacity={op}>
    <animate attributeName="stroke-dashoffset" from="36" to="0" dur=".7s" repeatCount="indefinite"/></path>)
  const trend=(kind,color)=>{
    const pts=result.hours.map((x,i)=>{const s=Math.max(0,x.solarKwh||0);const v=kind==='solar'?s:kind==='grid'?Math.max(0,homeKw-s):batteryKw;return `${i*11},${58-Math.min(52,v*12)}`}).join(' ')
    return <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5"/>
  }
  return <section className="tt-dash">
    <div className="tt-top">
      <strong>SMART ENERGY DASHBOARD</strong>
      <span>☀ Solar {solarKw>0.05?'Active':'Idle'}</span><span>🔌 Grid Connected</span>
      {mode==='hybrid'&&<span>🔋 Battery {Math.round(batteryPct)}%</span>}
      <span>⚡ Total Load {homeKw.toFixed(1)} kW</span><span>☀ Solar Gen {solarKw.toFixed(1)} kW</span>
      <span className={peak?'tt-peak':''}>Grid Import {gridKw.toFixed(1)} kW{peak?' · PEAK':''}</span>
      <span>{String(hour).padStart(2,'0')}:00 · {Math.round(h.outdoorC)}°C</span>
    </div>
    <div className="tt-grid">
      <aside className="tt-card">
        <h3>Energy Sources</h3>
        <svg viewBox="0 0 120 120" className="tt-donut">
          <circle cx="60" cy="60" r="44" fill="none" stroke="#e5e7eb" strokeWidth="20"/>
          <circle cx="60" cy="60" r="44" fill="none" stroke="#f59e0b" strokeWidth="20" strokeDasharray={`${pct(solarKw)*2.76} 276`} transform="rotate(-90 60 60)"/>
          <circle cx="60" cy="60" r="44" fill="none" stroke="#22c55e" strokeWidth="20" strokeDasharray={`${pct(batteryKw)*2.76} 276`} strokeDashoffset={-pct(solarKw)*2.76} transform="rotate(-90 60 60)"/>
          <circle cx="60" cy="60" r="44" fill="none" stroke="#ef4444" strokeWidth="20" strokeDasharray={`${pct(gridKw)*2.76} 276`} strokeDashoffset={-(pct(solarKw)+pct(batteryKw))*2.76} transform="rotate(-90 60 60)"/>
        </svg>
        <div className="tt-row"><span>☀ Solar</span><b>{pct(solarKw)}%</b></div>
        <div className="tt-row"><span>🔋 Battery</span><b>{pct(batteryKw)}%</b></div>
        <div className="tt-row"><span>🔌 Grid</span><b>{pct(gridKw)}%</b></div>
        <h3>Per-Room Consumption</h3>
        {rooms.map(r=><div className="tt-room" key={r.name}><div><b>{r.name}</b><small>Est. Bill: Rs {r.rsMo.toLocaleString()}/mo</small></div>
          <strong>{r.watts.toLocaleString()} W <i style={{background:r.watts>1400?'#ef4444':r.watts>700?'#f59e0b':'#22c55e'}}/></strong></div>)}
      </aside>
      <main className="tt-house">
        <House3D devices={devices} off={off} onToggle={toggle} mode={mode}
          solarKw={solarKw} batteryPct={batteryPct} peak={peak}/>
        {rooms.map(r=>{const[x,y]=ROOM_POS[r.name];return <div className="tt-label" key={r.name} style={{left:x+'%',top:y+'%'}}>
          <b>{r.name}</b><span>{r.watts.toLocaleString()} W</span><small>Rs {r.rsMo.toLocaleString()}/mo</small></div>})}
        <div className="tt-housebar">
          <button onClick={()=>setPlaying(!playing)}>{playing?'Pause day':'Play 24 hours'}</button>
          <input type="range" min="0" max="23" value={hour} onChange={e=>setHour(Number(e.target.value))}/>
          <small>Drag to rotate · click appliance dot to toggle</small>
        </div>
      </main>
      <aside className="tt-card">
        {peak&&homeKw>2&&<div className="tt-alert">⚠ <b>HIGH CONSUMPTION ALERT</b><br/>Peak tariff now. Switch heavy loads off first.</div>}
        <h3>💡 SWITCH THIS OFF FIRST</h3>
        {[...devices].sort((a,b)=>b.live-a.live).map((d,i)=><div className="tt-device" key={d.name}>
          <div><b>{i+1}. {d.name} — {off[d.name]?'OFF':d.live.toLocaleString()+' W'}</b>
          <small>Est. Rs {Math.round(d.live/1000*rate*d.hrs*30).toLocaleString()}/mo</small></div>
          <button className={'tt-toggle'+(off[d.name]?' off':'')} onClick={()=>toggle(d.name)} aria-label={'Toggle '+d.name}><span/></button>
        </div>)}
        {saved>0&&<p className="tt-saved">You saved ≈ Rs {Math.round(saved).toLocaleString()}/month</p>}
        <h3>Today's consumption trend</h3>
        <svg viewBox="0 0 260 65" style={{width:'100%'}}>{trend('solar','#f59e0b')}{trend('grid','#ef4444')}{trend('battery','#22c55e')}</svg>
        <small>☀ Solar · 🔌 Grid · 🔋 Battery</small>
      </aside>
    </div>
    <small className="tt-note">Tap glowing dots on the house or toggles to switch appliances. Watts estimated from ratings, weather and tariff; smart plugs/inverter data make them exact.</small>
  </section>
}
