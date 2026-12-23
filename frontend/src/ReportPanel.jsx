import { useState } from 'react'

const box = { background:'rgba(127,127,127,0.08)', border:'1px solid rgba(127,127,127,0.25)', borderRadius:16, padding:16, margin:'16px 0' }
const input = { padding:'9px 11px', borderRadius:10, border:'1px solid rgba(127,127,127,0.4)', background:'transparent', color:'inherit', marginRight:10, marginTop:10 }
const btn = { padding:'10px 16px', borderRadius:10, border:'none', cursor:'pointer', fontWeight:600, marginRight:10, marginTop:10 }

function money(v) {
  if (v === null || v === undefined) return ''
  const n = Math.round(v * 100) / 100
  return n < 0 ? 'Rs ' + Math.abs(n) + ' credit' : 'Rs ' + n
}
function esc(v) {
  const s = String(v ?? '')
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}
function iso(d) { return d.toISOString().slice(0, 10) }

export default function ReportPanel({ api, form, result, satellite }) {
  const [msg, setMsg] = useState('')
  const [mode, setMode] = useState('hourly')
  const [start, setStart] = useState(iso(new Date()))
  const [end, setEnd] = useState(iso(new Date(Date.now() + 6 * 86400000)))

  function period() {
    const today = new Date(); today.setHours(0,0,0,0)
    if (mode === 'hourly') return { label:'Hourly — next 24 hours', from: today, days: 1 }
    if (mode === '7d') return { label:'Daily — next 7 days', from: today, days: 7 }
    if (mode === '30d') return { label:'Daily — next 30 days', from: today, days: 30 }
    const from = new Date(start + 'T00:00:00')
    const to = new Date(end + 'T00:00:00')
    let days = Math.round((to - from) / 86400000) + 1
    if (!isFinite(days) || days < 1) days = 1
    if (days > 366) days = 366
    return { label:'Custom range', from, days }
  }

  async function collect() {
    const token = localStorage.getItem('tt_token')
    const headers = { Authorization:'Bearer ' + token }
    let user = null, plan = null, homes = [], rooms = [], devices = []
    try { user = JSON.parse(localStorage.getItem('tt_user') || 'null') } catch {}
    if (token) {
      try { const r = await fetch(api + '/billing/me', { headers }); if (r.ok) plan = await r.json() } catch {}
      try { const r = await fetch(api + '/homes', { headers }); if (r.ok) homes = await r.json() } catch {}
      const homeId = localStorage.getItem('tt_home_id')
      if (homeId) {
        try { const r = await fetch(api + '/rooms?homeId=' + homeId, { headers }); if (r.ok) rooms = await r.json() } catch {}
        try { const r = await fetch(api + '/devices?homeId=' + homeId, { headers }); if (r.ok) devices = await r.json() } catch {}
      }
    }
    return { user, plan, homes, rooms, devices, generatedAt: new Date().toLocaleString() }
  }

  function sections(data) {
    const r = result || {}
    const p = period()
    const to = new Date(p.from.getTime() + (p.days - 1) * 86400000)
    const out = []
    out.push(['Thermal Twin Report', ''])
    out.push(['Generated', data.generatedAt])
    out.push(['User', data.user ? (data.user.name || '') + ' <' + data.user.email + '>' : 'Guest'])
    out.push(['Plan', data.plan ? data.plan.plan + ' (' + data.plan.status + ')' : 'free'])
    out.push([])
    out.push(['REPORT PERIOD', ''])
    out.push(['Period type', p.label])
    out.push(['From', iso(p.from)])
    out.push(['To', iso(to)])
    out.push(['Days', p.days])
    out.push(['Projected Normal cost for period', money((r.dailyCostNormalRs || 0) * p.days)])
    out.push(['Projected Twin cost for period', money((r.dailyCostTwinRs || 0) * p.days)])
    out.push(['Projected saving for period', money((r.dailySavingRs || 0) * p.days)])
    out.push([])
    out.push(['DAILY SUMMARY (ONE SIMULATED DAY)', ''])
    out.push(['Normal day cost', money(r.dailyCostNormalRs)])
    out.push(['With Twin plan cost', money(r.dailyCostTwinRs)])
    out.push(['Daily saving', money(r.dailySavingRs)])
    out.push(['Monthly saving (30 days)', money(r.monthlySavingRs)])
    out.push([])
    out.push(['INPUTS', ''])
    out.push(['Outdoor peak C', form.outdoorPeakC])
    out.push(['Solar kW', form.solarKw])
    out.push(['AC count', form.acCount])
    out.push(['Home size sq ft', form.homeSizeSqFt])
    out.push(['Peak rate Rs/kWh', form.peakRate])
    out.push(['Off-peak rate Rs/kWh', form.offPeakRate])
    out.push(['Export rate Rs/kWh', form.exportRate])
    out.push([])
    out.push(['DAILY SCHEDULE', ''])
    ;(r.schedule || []).forEach(s => out.push([s, '']))
    out.push([])
    if (satellite) {
      out.push(['SATELLITE ROOF TWIN', ''])
      out.push(['Estimated roof sq ft', satellite.estimatedRoofSqFt])
      out.push(['Max solar on roof kW', satellite.maxSolarKwOnRoof])
      out.push(['Shade risk', satellite.shadeRisk])
      out.push(['Location', satellite.latitude + ', ' + satellite.longitude])
      out.push([])
    }
    if (data.homes.length) {
      out.push(['MY HOMES', ''])
      out.push(['Name', 'City', 'Solar kW', 'AC count', 'Size sq ft'])
      data.homes.forEach(h => out.push([h.name, h.city, h.solar_kw, h.ac_count, h.home_size_sqft]))
      out.push([])
    }
    if (data.rooms.length) {
      out.push(['ROOMS', ''])
      out.push(['Name', 'Size sq ft', 'Floor', 'Sun', 'AC'])
      data.rooms.forEach(x => out.push([x.name, x.size_sqft, x.floor, x.sun_exposure, x.has_ac ? 'Yes' : 'No']))
      out.push([])
    }
    if (data.devices.length) {
      out.push(['DEVICES', ''])
      out.push(['Name', 'Type', 'Watts', 'Control', 'Safety locked'])
      data.devices.forEach(x => out.push([x.name, x.type, x.power_watts, x.control_method, x.safety_locked ? 'Yes' : 'No']))
      out.push([])
    }
    if (p.days === 1) {
      out.push(['HOUR BY HOUR', ''])
      out.push(['Hour', 'Outdoor C', 'Indoor Normal C', 'Indoor Twin C', 'Solar kWh', 'Cost Normal Rs', 'Cost Twin Rs'])
      ;(r.hours || []).forEach(h => out.push([h.hour, h.outdoorC, h.indoorNormalC, h.indoorTwinC, h.solarKwh, h.costNormalRs, h.costTwinRs]))
    } else {
      out.push(['DAY BY DAY PROJECTION', ''])
      out.push(['Date', 'Normal cost Rs', 'Twin cost Rs', 'Saving Rs', 'Cumulative saving Rs'])
      let cumulative = 0
      for (let i = 0; i < p.days; i++) {
        const d = new Date(p.from.getTime() + i * 86400000)
        cumulative += (r.dailySavingRs || 0)
        out.push([iso(d), r.dailyCostNormalRs, r.dailyCostTwinRs, r.dailySavingRs, Math.round(cumulative * 100) / 100])
      }
    }
    out.push([])
    out.push(['Note', 'Calibrated estimate based on your home inputs, live weather and tariff rates. Multi-day periods project the simulated day across the selected dates. Accuracy improves further after your first real bill check, when the Twin learns your home calibration factor.'])
    return out
  }

  async function downloadExcel() {
    if (!result) { setMsg('Wait for results to load first.'); return }
    const data = await collect()
    const csv = sections(data).map(row => row.map(esc).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type:'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url; a.download = 'thermal-twin-report-' + mode + '.csv'; a.click()
    URL.revokeObjectURL(url)
    setMsg('Excel report downloaded for the selected period.')
  }

  async function downloadPdf() {
    if (!result) { setMsg('Wait for results to load first.'); return }
    const win = window.open('', '_blank')
    if (!win) { setMsg('Popup blocked — allow popups for this site, then try again.'); return }
    const data = await collect()
    let body = ''; let inTable = false
    sections(data).forEach(row => {
      if (row.length > 2) {
        if (!inTable) { body += '<table>'; inTable = true }
        body += '<tr>' + row.map(c => '<td>' + String(c ?? '') + '</td>').join('') + '</tr>'
        return
      }
      if (inTable) { body += '</table>'; inTable = false }
      if (!row.length) { body += '<div style="height:14px"></div>'; return }
      if (row[1] === '' && String(row[0]).length > 3 && String(row[0]) === String(row[0]).toUpperCase()) {
        body += '<h2>' + row[0] + '</h2>'; return
      }
      body += '<div class="kv"><span>' + row[0] + '</span><b>' + (row[1] ?? '') + '</b></div>'
    })
    if (inTable) body += '</table>'
    win.document.write('<!doctype html><html><head><title>Thermal Twin Report</title>' +
      '<style>body{font-family:Inter,system-ui,sans-serif;color:#0b1020;max-width:820px;margin:32px auto;padding:0 20px}' +
      'h1{margin-bottom:4px}h2{margin:26px 0 10px;border-bottom:2px solid #06b6d4;padding-bottom:6px}' +
      '.kv{display:flex;justify-content:space-between;gap:20px;padding:7px 0;border-bottom:1px solid #e5e7eb}' +
      'table{border-collapse:collapse;width:100%;font-size:13px}td{border:1px solid #e5e7eb;padding:6px 8px}' +
      '@media print{button{display:none}}</style></head><body>' +
      '<button onclick="window.print()" style="padding:10px 16px;font-weight:700">Save as PDF / Print</button>' +
      '<h1>Thermal Twin Report</h1><p>Your home heat, solar, and bill — simulated before you spend.</p>' +
      body + '</body></html>')
    win.document.close()
    setMsg('PDF report opened for the selected period — click Save as PDF / Print in that tab.')
  }

  return (
    <section style={box}>
      <h2 style={{marginTop:0}}>Your Report</h2>
      <p style={{opacity:0.85, margin:0}}>Choose a time period, then download everything: summary, inputs, schedule, satellite roof, your home, rooms, devices and plan.</p>
      <div>
        <select style={input} value={mode} onChange={e=>setMode(e.target.value)}>
          <option value="hourly">Hourly — next 24 hours</option>
          <option value="7d">Daily — next 7 days</option>
          <option value="30d">Daily — next 30 days</option>
          <option value="custom">Custom dates</option>
        </select>
        {mode === 'custom' && <>
          <input style={input} type="date" value={start} onChange={e=>setStart(e.target.value)} />
          <input style={input} type="date" value={end} onChange={e=>setEnd(e.target.value)} />
        </>}
      </div>
      <button style={btn} onClick={downloadPdf}>Download PDF report</button>
      <button style={btn} onClick={downloadExcel}>Download Excel report</button>
      {result && (() => {
        const p = period()
        const to = new Date(p.from.getTime() + (p.days - 1) * 86400000)
        return (
          <div style={{marginTop:16}}>
            {/* REPORT_PREVIEW_V1 */}
            <p style={{margin:'0 0 8px'}}><strong>{p.label}</strong> · {iso(p.from)} to {iso(to)} · {p.days} day{p.days > 1 ? 's' : ''}</p>
            <p style={{margin:'0 0 10px', opacity:0.9}}>
              Normal: <b>{money((result.dailyCostNormalRs || 0) * p.days)}</b> · Twin: <b>{money((result.dailyCostTwinRs || 0) * p.days)}</b> · Saving: <b>{money((result.dailySavingRs || 0) * p.days)}</b>
            </p>
            <div style={{overflowX:'auto', maxHeight:320, overflowY:'auto'}}>
              <table style={{borderCollapse:'collapse', width:'100%', fontSize:14}}>
                <tbody>
                  {p.days === 1
                    ? (result.hours || []).map(h => (
                        <tr key={h.hour}>
                          <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>{h.hour}:00</td>
                          <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>Out {h.outdoorC}°C</td>
                          <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>Normal {h.indoorNormalC}°C</td>
                          <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>Twin {h.indoorTwinC}°C</td>
                          <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>Solar {h.solarKwh} kWh</td>
                          <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>{money(h.costNormalRs)} → {money(h.costTwinRs)}</td>
                        </tr>))
                    : Array.from({length: p.days}, (_, i) => {
                        const d = new Date(p.from.getTime() + i * 86400000)
                        return (
                          <tr key={i}>
                            <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>{iso(d)}</td>
                            <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>Normal {money(result.dailyCostNormalRs)}</td>
                            <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>Twin {money(result.dailyCostTwinRs)}</td>
                            <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>Saving {money(result.dailySavingRs)}</td>
                            <td style={{padding:'6px 8px', borderBottom:'1px solid rgba(127,127,127,0.25)'}}>Total saved {money((result.dailySavingRs || 0) * (i + 1))}</td>
                          </tr>)
                      })}
                </tbody>
              </table>
            </div>
          </div>
        )
      })()}
      {msg && <p style={{marginTop:12}}>{msg}</p>}
    </section>
  )
}
