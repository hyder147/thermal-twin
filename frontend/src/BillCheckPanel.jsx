import { useEffect, useState } from 'react'

export default function BillCheckPanel({ api, result }) {
  const predictedDefault = result ? Math.round((Math.max(0, result.dailyCostNormalRs) + (result.exportCreditNormalRs || 0)) * 30) : 0
  const [predicted, setPredicted] = useState('')
  const [actual, setActual] = useState('')
  const [outcome, setOutcome] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (predictedDefault > 0) setPredicted(String(predictedDefault)) }, [predictedDefault])

  async function submit() {
    const token = localStorage.getItem('tt_token')
    const homeId = localStorage.getItem('tt_home_id')
    if (!token) { setMessage('Login first, then save your home in My Home.'); return }
    if (!homeId) { setMessage('Save/select your home in My Home first.'); return }
    const p = Number(predicted), a = Number(actual)
    if (!(p > 0) || !(a > 0)) { setMessage('Enter both predicted and real bill amounts above zero.'); return }
    if (p < 500) { setMessage('Predicted bill is too low to calibrate (solar credit season). Raise outdoor peak / AC sliders to your bill month, or type the predicted bill for that month.'); return }
    const f = a / p
    if (f < 0.2 || f > 5) { setMessage('That gap is too large to calibrate safely. Check sliders match your bill month, then try again.'); return }
    setBusy(true); setMessage('')
    try {
      const res = await fetch(api + '/bill-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ homeId, predictedRs: p, actualRs: a }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Bill check failed')
      setOutcome(data)
      localStorage.setItem('tt_calibration_factor', String(data.calibrationFactor))
      setMessage(data.message)
    } catch (e) { setMessage(e.message) } finally { setBusy(false) }
  }

  return (
    <section>
      <h2>Bill check — teach your Twin</h2>
      <p className="muted">Enter your real electricity bill. Twin compares it with the prediction, shows accuracy, and calibrates future estimates to your home.</p>
      <div className="row"><span>Twin predicted monthly bill (Rs)</span>
        <input type="number" min="1" value={predicted} onChange={(e) => setPredicted(e.target.value)} /></div>
      <div className="row"><span>Your real bill (Rs)</span>
        <input type="number" min="1" placeholder="e.g. 18000" value={actual} onChange={(e) => setActual(e.target.value)} /></div>
      <button onClick={submit} disabled={busy}>{busy ? 'Checking…' : 'Check bill and calibrate'}</button>
      {message && <p>{message}</p>}
      {outcome && (
        <div className="cards">
          <div className="card"><span>Accuracy</span><strong>{outcome.accuracyPercent}%</strong></div>
          <div className="card"><span>Calibration factor</span><strong>×{outcome.calibrationFactor}</strong></div>
        </div>
      )}
    </section>
  )
}
