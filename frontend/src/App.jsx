import { useEffect, useState } from 'react'
import './App.css'
import AuthPanel from './AuthPanel'
import PricingPanel from './PricingPanel'
import MyHomePanel from './MyHomePanel'
import ReportPanel from './ReportPanel'
import BillCheckPanel from './BillCheckPanel'
import BluetoothPanel from './BluetoothPanel'
import ModePanel from './ModePanel'
import LivingTwin from './LivingTwin'
import ConnectDevicesPanel from './ConnectDevicesPanel'
import AutoHousePanel from './AutoHousePanel'
import BillUploadPanel from './BillUploadPanel'
import WhatsAppPlanPanel from './WhatsAppPlanPanel'
import ProofPanel from './ProofPanel'
import UrduVoicePanel from './UrduVoicePanel'
import PaymentPanel from './PaymentPanel'
import HeroPanel from './HeroPanel'
import AdminPanel from './AdminPanel'
const API = '/api'
export default function App() {
  const [form, setForm] = useState({ outdoorPeakC:42, solarKw:5, acCount:2, peakRate:46.85, offPeakRate:34.53, exportRate:8.13, homeSizeSqFt:1500 })
  const [result, setResult] = useState(null)
  const [satellite, setSatellite] = useState(null)
  const [homeMode, setHomeMode] = useState(localStorage.getItem('tt_home_mode') || 'hybrid')
  function changeMode(m) { setHomeMode(m); localStorage.setItem('tt_home_mode', m); if (m === 'none') update('solarKw', 0); else if (!form.solarKw) update('solarKw', 5) }
  const [coords, setCoords] = useState({ lat: 24.8607, lon: 67.0011 })
  const [satMsg, setSatMsg] = useState('')
  const [page,setPage]=useState(()=>new URLSearchParams(location.search).get('page')||'home')
  async function simulate(nextForm = form) {
    const r = await fetch(API + '/simulate', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(nextForm) })
    setResult(await r.json())
  }
  useEffect(() => {
    fetch(API + '/satellite?homeSizeSqFt=' + form.homeSizeSqFt + '&lat=' + coords.lat + '&lon=' + coords.lon).then(r=>r.json()).then(setSatellite).catch(()=>{})
  }, [form.homeSizeSqFt, coords])
  useEffect(() => {
    fetch(API + '/weather').then(r=>r.json()).then(w=>{
      const temps = w.hourly?.temperature_2m?.slice(0,24) || []
      if (temps.length) {
        const peak = Math.round(Math.max(...temps))
        setForm(f=>{ const next={...f,outdoorPeakC:peak}; simulate(next); return next })
      } else simulate()
    }).catch(()=>simulate())
  }, [])
  function update(key, value) {
    const next = { ...form, [key]: Number(value) }
    setForm(next); simulate(next)
  }
  return (
    <div className="app">
      <header className="navbar">
        <div className="brand"><img className="logo" src="/logo.webp" alt="Thermal Twin logo" /><div><h1>Thermal Twin</h1><p>Home heat, solar, bill - before you spend</p></div></div>
      </header>
      <nav className="tabs">
        {[['home','Home'],['plan','Plan'],['devices','Devices'],['reports','Reports'],['account','Account']].map(([id,label])=>
          <button key={id} className={page===id?'tab active':'tab'} onClick={()=>setPage(id)}>{label}</button>)}
      </nav>
      {page==='account' && <><AuthPanel api={API} /><PricingPanel api={API} /><PaymentPanel /><AdminPanel api={API} /><MyHomePanel api={API} form={form} /></>}
      {page==='home' && <><HeroPanel result={result} form={form} /><ModePanel mode={homeMode} onMode={changeMode} />{homeMode !== 'none' && <BluetoothPanel />}</>}
      {page==='plan' && <><BillUploadPanel /><WhatsAppPlanPanel result={result} /><ProofPanel result={result} /><UrduVoicePanel result={result} /><BillCheckPanel api={API} result={result} /></>}
      {page==='devices' && <><ConnectDevicesPanel /><AutoHousePanel /></>}
      {page==='reports' && <ReportPanel api={API} form={form} result={result} satellite={satellite} />}
      {(page==='home'||page==='plan') && <>
      <section>
        <label>Outdoor peak °C: {form.outdoorPeakC}</label>
        <input type="range" min="20" max="50" value={form.outdoorPeakC} onChange={e=>update('outdoorPeakC',e.target.value)} />
        <label>Solar kW: {form.solarKw}</label>
        <input type="range" min="0" max="15" value={form.solarKw} onChange={e=>update('solarKw',e.target.value)} />
        <label>AC count: {form.acCount}</label>
        <input type="range" min="1" max="6" value={form.acCount} onChange={e=>update('acCount',e.target.value)} />
        <label>Home size sq ft: {form.homeSizeSqFt}</label>
        <input type="range" min="600" max="4000" step="100" value={form.homeSizeSqFt} onChange={e=>update('homeSizeSqFt',e.target.value)} />
      </section>
      <LivingTwin result={result} mode={homeMode} form={form} />
      {result && <>
        <div className="cards">
          <section><small>Normal day</small><h2>{result.dailyCostNormalRs < 0 ? 'Rs ' + Math.abs(result.dailyCostNormalRs) + ' credit' : 'Rs ' + result.dailyCostNormalRs}</h2></section>
          <section><small>With Twin plan</small><h2>{result.dailyCostTwinRs < 0 ? 'Rs ' + Math.abs(result.dailyCostTwinRs) + ' credit' : 'Rs ' + result.dailyCostTwinRs}</h2></section>
          <section className="save"><small>Monthly saving</small><h2>Rs {result.monthlySavingRs}</h2></section>
        </div>
        <div className="cards">
          <section><small>Bill shock predictor</small><h2>Rs {Math.round(Math.max(0,result.dailyCostNormalRs)*30).toLocaleString()}</h2><p>Projected month bill, normal use</p></section>
          {homeMode === 'none'
            ? <section><small>Peak shifting saving</small><h2>Rs {result.dailySavingRs}/day</h2><p>Pre-cool off-peak, coast 6–10 PM peak tariff</p></section>
            : <section><small>Solar waste meter</small><h2>{result.hours.reduce((a,h)=>a+Math.max(0,h.solarKwh),0).toFixed(1)} kWh</h2><p>Solar generated today - use it, don't export cheap</p></section>}
          <section><small>Comfort score</small><h2>{Math.max(70,100-Math.round(Math.abs(result.hours[20].indoorTwinC-26)*8))}/100</h2><p>Twin evening comfort while saving</p></section>
        </div>
        {satellite && <section><h2>{homeMode === 'none' ? 'Satellite roof twin - your future solar potential' : 'Satellite roof twin'}</h2>
          <div className="row"><span>Estimated roof</span><b>{satellite.estimatedRoofSqFt} sq ft</b></div>
          <div className="row"><span>Max solar on roof</span><b>{satellite.maxSolarKwOnRoof} kW</b></div>
          <div className="row"><span>Shade risk</span><b>{satellite.shadeRisk}</b></div>
          <div className="row"><span>Location</span><b>{satellite.latitude}, {satellite.longitude}</b></div>
          {/* SAT_VERIFY_V1 */}
          {satellite.solarIrradianceKwhM2Day != null && <div className="row"><span>NASA solar irradiance (annual avg)</span><b>{satellite.solarIrradianceKwhM2Day} kWh/m²/day</b></div>}
          {satellite.avgTempC != null && <div className="row"><span>NASA avg temperature</span><b>{satellite.avgTempC}°C</b></div>}
          <div className="row"><span>Source</span><b>{satellite.source || 'NASA POWER'}</b></div>
          {satellite.fetchedAt && <div className="row"><span>Fetched</span><b>{new Date(satellite.fetchedAt).toLocaleString()}</b></div>}
          {satellite.roofFormula && <p style={{opacity:0.8}}>{satellite.roofFormula}</p>}
          {/* READABLE_VERIFY_V1 */}
          {satellite.monthlyIrradiance && Object.keys(satellite.monthlyIrradiance).length > 0 && (
            <details style={{marginTop:12}}>
              <summary style={{cursor:'pointer',fontWeight:700}}>How to verify this satellite data</summary>
              <p style={{opacity:0.85,lineHeight:1.6}}>These monthly values come from NASA POWER for your coordinates ({satellite.latitude}, {satellite.longitude}), satellite-derived climatology (MERRA2 + SYN1DEG, 2001–2025). Compare any month below with the raw NASA data link.</p>
              <div style={{overflowX:'auto'}}>
                <table style={{borderCollapse:'collapse',width:'100%',fontSize:14}}>
                  <thead><tr>
                    <th style={{textAlign:'left',padding:'6px 8px'}}>Month</th>
                    <th style={{textAlign:'left',padding:'6px 8px'}}>Solar kWh/m²/day</th>
                    <th style={{textAlign:'left',padding:'6px 8px'}}>Avg temp °C</th>
                  </tr></thead>
                  <tbody>
                    {Object.keys(satellite.monthlyIrradiance).map(m => (
                      <tr key={m}>
                        <td style={{padding:'6px 8px',borderTop:'1px solid rgba(127,127,127,0.25)'}}>{m}</td>
                        <td style={{padding:'6px 8px',borderTop:'1px solid rgba(127,127,127,0.25)'}}>{satellite.monthlyIrradiance[m]}</td>
                        <td style={{padding:'6px 8px',borderTop:'1px solid rgba(127,127,127,0.25)'}}>{satellite.monthlyTemp ? satellite.monthlyTemp[m] : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
          <div style={{display:'flex',flexWrap:'wrap',gap:10,marginTop:10}}>
            <button style={{padding:'10px 16px',borderRadius:10,border:'none',cursor:'pointer',fontWeight:600}}
              onClick={() => {
                if (!navigator.geolocation) { setSatMsg('GPS not available in this browser.'); return }
                setSatMsg('Getting your location…')
                navigator.geolocation.getCurrentPosition(
                  pos => { setCoords({ lat: Math.round(pos.coords.latitude * 10000) / 10000, lon: Math.round(pos.coords.longitude * 10000) / 10000 }); setSatMsg('Location updated from your GPS.') },
                  () => setSatMsg('Location permission denied - showing Karachi default.'))
              }}>Use my location</button>
            {satellite.sourceUrl && <a href={satellite.sourceUrl} target="_blank" rel="noreferrer"
              style={{padding:'10px 16px',borderRadius:10,background:'#ffffff22',color:'inherit',fontWeight:600,textDecoration:'none'}}>Raw NASA data (technical)</a>}
          </div>
          {satMsg && <p style={{marginTop:10}}>{satMsg}</p>}
        </section>}
        <section><h2>Home Twin heat map</h2>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:12}}>
            {[['Living',0],['Bedroom 1',-0.6],['Bedroom 2',0.4],['Kitchen',1.2],['Roof',6],['Solar roof',-2]].map(([name,delta])=>{
              const t=result.hours[14].indoorTwinC+delta
              const bg=t>32?'#ef4444':t>28?'#f97316':t>25?'#eab308':'#22c55e'
              return <div key={name} style={{background:bg+'33',border:`1px solid ${bg}`,borderRadius:16,padding:16}}>
                <b>{name}</b><div style={{fontSize:28}}>{t.toFixed(1)}°C</div></div>
            })}
          </div>
        </section>
        <section><h2>Temperature curve</h2>
          <svg viewBox="0 0 720 220" style={{width:'100%',height:220}}>
            <polyline fill="none" stroke="#f97316" strokeWidth="3"
              points={result.hours.map((h,i)=>`${i*31},${200-(h.outdoorC-20)*6}`).join(' ')} />
            <polyline fill="none" stroke="#38bdf8" strokeWidth="3"
              points={result.hours.map((h,i)=>`${i*31},${200-(h.indoorNormalC-20)*6}`).join(' ')} />
            <polyline fill="none" stroke="#4ade80" strokeWidth="3"
              points={result.hours.map((h,i)=>`${i*31},${200-(h.indoorTwinC-20)*6}`).join(' ')} />
          </svg>
          <div className="row"><span style={{color:'#f97316'}}>Outdoor</span><span style={{color:'#38bdf8'}}>Normal indoor</span><span style={{color:'#4ade80'}}>Twin indoor</span></div>
        </section>
        <section><h2>Device control</h2>
          {[
            ['Living AC','Pre-cool 10 AM-3 PM, coast 6-10 PM','Smart AC / IR'],
            ['Washing machine','Run 12 PM solar time','Smart plug'],
            ['Water pump','Run 1 PM solar time','Smart plug'],
            ['Geyser','Heat 2 PM, avoid peak','Smart plug'],
            ['Solar battery','Charge noon, discharge 6-10 PM','Inverter API'],
            ['Fridge','Monitor only, never auto-off','Safety locked'],
          ].map(([name,plan,via])=>(
            <div key={name} className="row"><b>{name}</b><span>{plan}</span><span>{via}</span></div>
          ))}
        </section>
        <section><h2>What-if upgrades</h2>
          <div className="row"><span>Add 2 kW solar</span><b>Payback ~18-24 months</b></div>
          <div className="row"><span>Inverter AC upgrade</span><b>Save ~25-35% AC cost</b></div>
          <div className="row"><span>Roof insulation / reflective paint</span><b>Indoor -2 to -4°C peak</b></div>
          <div className="row"><span>Battery 5 kWh</span><b>Peak shaving, load-shedding backup</b></div>
        </section>
        <section><h2>Smart alerts</h2>
          <div className="row">Peak tariff starts 6 PM - coast mode ready</div>
          <div className="row">Solar surplus at noon - run washing/pump</div>
          <div className="row">AC usage higher than normal - service check suggested</div>
          <div className="row">Sleep mode: comfort first, saving second</div>
        </section>
        <section><h2>Today schedule</h2>
          {result.schedule.map((s,i)=><div key={i} className="row">{s}</div>)}
        </section>
        <section><h2>Hour by hour</h2>
          <div className="table">
            {result.hours.map(h=>(
              <div key={h.hour} className="row">
                <span>{h.hour}:00</span><span>Out {h.outdoorC}°C</span>
                <span>Normal {h.indoorNormalC}°C</span><span>Twin {h.indoorTwinC}°C</span>
                <span>Solar {h.solarKwh} kWh</span><span>Rs {h.costNormalRs} → {h.costTwinRs}</span>
              </div>))}
          </div>
        </section>
      </>}
      </>}
    </div>
  )
}
