import { useState } from 'react'

const TYPES = [
  { id:'plug', title:'Smart Plug', desc:'TV, pump, microwave, washing machine, geyser. One plug per device.', brand:'Tuya / Smart Life' },
  { id:'ir', title:'IR Blaster for AC', desc:'Control normal AC like remote: on/off, temp, mode.', brand:'Tuya / Smart Life' },
  { id:'inverter', title:'Solar Inverter Cloud', desc:'Real solar, battery, load data. Inverter mode control if allowed.', brand:'itel cloud' },
  { id:'smartac', title:'Smart AC Wi-Fi', desc:'AC with built-in Wi-Fi app control.', brand:'Brand app' },
]

export default function ConnectDevicesPanel(){
  const [connected,setConnected]=useState(()=>JSON.parse(localStorage.getItem('tt-connected')||'{}'))
  const toggle=(id)=>{
    const next={...connected,[id]:!connected[id]}
    setConnected(next); localStorage.setItem('tt-connected',JSON.stringify(next))
  }
  return <section className="card">
    <h2>Connect Devices - Real Remote Control</h2>
    <p>Simulator toggles only change numbers. Real on/off needs a connected device below.</p>
    <div className="grid">
      {TYPES.map(t=><div key={t.id} className="mini">
        <h3>{t.title}</h3><p>{t.desc}</p><p><b>{t.brand}</b></p>
        <button onClick={()=>toggle(t.id)}>{connected[t.id]?'Connected (simulator) - Disconnect':'Connect'}</button>
        {connected[t.id] && <p>Next: link account to enable real control.</p>}
      </div>)}
    </div>
    <p>Safety: fridge monitor only, never auto-off. AC temp limit and user override always.</p>
  </section>
}
