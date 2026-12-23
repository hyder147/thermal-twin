const box = { background:'rgba(127,127,127,0.08)', border:'1px solid rgba(127,127,127,0.25)', borderRadius:16, padding:16, margin:'16px 0' }

const MODES = [
  {
    id:'none', title:'No solar / no inverter',
    desc:'AC cost, peak shifting, bill predictor, comfort, future solar payback.',
    connect:[
      'Automatic now: live weather + tariff by your location',
      'Smart plug on AC / geyser - real usage + control (coming)',
      'CT-clamp whole-home monitor - every watt, automatic (coming)',
      'Real bill entry - Twin calibrates to your home'
    ]
  },
  {
    id:'solar', title:'Solar only',
    desc:'Panels + on-grid inverter. Generation vs usage, export waste, net-metering bill.',
    connect:[
      'Automatic now: live weather + satellite roof + tariff',
      'On-grid inverter Wi-Fi account - Growatt / Solis / Huawei (coming)',
      'CT clamp on solar + grid lines - real flow (coming)',
      'Real bill entry - Twin calibrates to your home'
    ]
  },
  {
    id:'hybrid', title:'Solar + hybrid inverter + battery',
    desc:'Full Twin: battery plan, load-shedding backup, peak coast, export control.',
    connect:[
      'Automatic now: live weather + satellite roof + tariff',
      'Inverter Bluetooth - connect below and test your inverter',
      'Inverter Wi-Fi / cloud account - itel and others (coming)',
      'Battery BMS + real bill calibration'
    ]
  }
]

export default function ModePanel({ mode, onMode }) {
  const active = MODES.find(m => m.id === mode) || MODES[2]
  return (
    <section style={box}>
      <h2 style={{marginTop:0}}>What does your home have?</h2>
      <div style={{display:'flex', flexWrap:'wrap', gap:12}}>
        {MODES.map(m => (
          <button key={m.id} onClick={() => onMode(m.id)}
            style={{
              flex:'1 1 200px', textAlign:'left', cursor:'pointer', borderRadius:14, padding:14,
              border: mode === m.id ? '2px solid #22d3ee' : '1px solid rgba(127,127,127,0.35)',
              background: mode === m.id ? 'rgba(34,211,238,0.14)' : 'transparent', color:'inherit'
            }}>
            <b>{m.title}</b>
            <div style={{opacity:0.85, marginTop:6, lineHeight:1.5}}>{m.desc}</div>
          </button>
        ))}
      </div>
      <h3>How your home connects</h3>
      <ul style={{margin:0, paddingLeft:20}}>
        {active.connect.map((c, i) => <li key={i}>{c}</li>)}
      </ul>
    </section>
  )
}
