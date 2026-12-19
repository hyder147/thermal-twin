import { useCallback, useEffect, useState } from 'react'

const box = { background:'rgba(127,127,127,0.08)', border:'1px solid rgba(127,127,127,0.25)', borderRadius:16, padding:16, margin:'16px 0' }
const input = { padding:'9px 11px', borderRadius:10, border:'1px solid rgba(127,127,127,0.4)', background:'transparent', color:'inherit' }
const btn = { padding:'9px 14px', borderRadius:10, border:'none', cursor:'pointer', fontWeight:600 }
const row = { display:'flex', flexWrap:'wrap', gap:10, marginTop:10, alignItems:'center' }

export default function MyHomePanel({ api, form }) {
  const [homes, setHomes] = useState([])
  const [homeId, setHomeId] = useState(localStorage.getItem('tt_home_id') || '')
  const [rooms, setRooms] = useState([])
  const [devices, setDevices] = useState([])
  const [homeName, setHomeName] = useState('My Home')
  const [room, setRoom] = useState({ name:'', sizeSqFt:150, hasAc:true, floor:0, sunExposure:'west' })
  const [device, setDevice] = useState({ name:'', type:'AC', brand:'', controlMethod:'manual', powerWatts:1500, safetyLocked:false })
  const [msg, setMsg] = useState('')
  const token = () => localStorage.getItem('tt_token')
  const headers = () => ({ 'Content-Type':'application/json', Authorization:'Bearer ' + token() })

  const loadHomes = useCallback(() => {
    if (!token()) { setHomes([]); return }
    fetch(api + '/homes', { headers: headers() })
      .then(r => r.ok ? r.json() : []).then(list => {
        setHomes(list)
        if (list.length && !list.some(h => h.id === homeId)) {
          setHomeId(list[0].id); localStorage.setItem('tt_home_id', list[0].id)
        }
      }).catch(() => {})
  }, [api, homeId])

  const loadRoomsDevices = useCallback(() => {
    if (!token() || !homeId) { setRooms([]); setDevices([]); return }
    fetch(api + '/rooms?homeId=' + homeId, { headers: headers() })
      .then(r => r.ok ? r.json() : []).then(setRooms).catch(() => {})
    fetch(api + '/devices?homeId=' + homeId, { headers: headers() })
      .then(r => r.ok ? r.json() : []).then(setDevices).catch(() => {})
  }, [api, homeId])

  useEffect(() => {
    loadHomes()
    window.addEventListener('tt-auth', loadHomes)
    return () => window.removeEventListener('tt-auth', loadHomes)
  }, [loadHomes])
  useEffect(loadRoomsDevices, [loadRoomsDevices])

  async function post(path, body) {
    const r = await fetch(api + path, { method:'POST', headers: headers(), body: JSON.stringify(body) })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(data.error || 'Save failed')
    return data
  }

  async function saveHome() {
    if (!token()) { setMsg('Login above first, then save your home.'); return }
    try {
      const data = await post('/homes', {
        name: homeName || 'My Home', city:'Karachi',
        solarKw: form.solarKw, acCount: form.acCount, homeSizeSqFt: form.homeSizeSqFt,
        peakRate: form.peakRate, offPeakRate: form.offPeakRate, exportRate: form.exportRate
      })
      setHomeId(data.id); localStorage.setItem('tt_home_id', data.id)
      setMsg('Home saved to your account.'); loadHomes()
    } catch (e) { setMsg(e.message) }
  }

  async function addRoom(e) {
    e.preventDefault()
    try { await post('/rooms', { homeId, ...room, sizeSqFt:Number(room.sizeSqFt), floor:Number(room.floor) })
      setRoom({ ...room, name:'' }); setMsg('Room added.'); loadRoomsDevices()
    } catch (err) { setMsg(err.message) }
  }

  async function addDevice(e) {
    e.preventDefault()
    try { await post('/devices', { homeId, ...device, powerWatts:Number(device.powerWatts) })
      setDevice({ ...device, name:'' }); setMsg('Device added.'); loadRoomsDevices()
    } catch (err) { setMsg(err.message) }
  }

  return (
    <section style={box}>
      <h2 style={{marginTop:0}}>My Home</h2>
      <div style={row}>
        <input style={input} value={homeName} onChange={e=>setHomeName(e.target.value)} placeholder="Home name" />
        <button style={btn} onClick={saveHome}>Save home from sliders</button>
        {homes.length > 0 && (
          <select style={input} value={homeId} onChange={e=>{ setHomeId(e.target.value); localStorage.setItem('tt_home_id', e.target.value) }}>
            {homes.map(h => <option key={h.id} value={h.id}>{h.name} · {h.city} · {h.solar_kw} kW solar</option>)}
          </select>
        )}
      </div>

      {homeId && <>
        <h3>Rooms</h3>
        {rooms.length === 0 ? <p style={{opacity:0.8}}>No rooms yet.</p> :
          <ul>{rooms.map(r => <li key={r.id}>{r.name} — {r.size_sqft} sq ft, floor {r.floor}, {r.sun_exposure} sun{r.has_ac ? ', AC' : ''}</li>)}</ul>}
        <form onSubmit={addRoom} style={row}>
          <input style={input} required placeholder="Room name" value={room.name} onChange={e=>setRoom({...room,name:e.target.value})} />
          <input style={{...input,width:90}} type="number" value={room.sizeSqFt} onChange={e=>setRoom({...room,sizeSqFt:e.target.value})} />
          <input style={{...input,width:70}} type="number" value={room.floor} onChange={e=>setRoom({...room,floor:e.target.value})} />
          <select style={input} value={room.sunExposure} onChange={e=>setRoom({...room,sunExposure:e.target.value})}>
            <option value="east">East sun</option><option value="west">West sun</option>
            <option value="south">South sun</option><option value="north">North sun</option>
          </select>
          <label><input type="checkbox" checked={room.hasAc} onChange={e=>setRoom({...room,hasAc:e.target.checked})} /> AC</label>
          <button style={btn}>Add room</button>
        </form>

        <h3>Devices</h3>
        {devices.length === 0 ? <p style={{opacity:0.8}}>No devices yet.</p> :
          <ul>{devices.map(d => <li key={d.id}>{d.name} — {d.type}, {d.power_watts}W, {d.control_method}{d.safety_locked ? ', safety locked' : ''}</li>)}</ul>}
        <form onSubmit={addDevice} style={row}>
          <input style={input} required placeholder="Device name" value={device.name} onChange={e=>setDevice({...device,name:e.target.value})} />
          <select style={input} value={device.type} onChange={e=>setDevice({...device,type:e.target.value})}>
            <option>AC</option><option>Fridge</option><option>Geyser</option><option>Pump</option><option>EV charger</option><option>Other</option>
          </select>
          <input style={{...input,width:100}} type="number" value={device.powerWatts} onChange={e=>setDevice({...device,powerWatts:e.target.value})} />
          <select style={input} value={device.controlMethod} onChange={e=>setDevice({...device,controlMethod:e.target.value})}>
            <option value="manual">Manual</option><option value="smart plug">Smart plug</option>
            <option value="IR blaster">IR blaster</option><option value="inverter">Inverter</option>
          </select>
          <label><input type="checkbox" checked={device.safetyLocked} onChange={e=>setDevice({...device,safetyLocked:e.target.checked})} /> Never auto-off</label>
          <button style={btn}>Add device</button>
        </form>
      </>}
      {msg && <p style={{marginTop:12}}>{msg}</p>}
    </section>
  )
}
