import { useEffect, useRef, useState } from 'react'

const FF01 = '0000ff01-0000-1000-8000-00805f9b34fb'

export default function BluetoothPanel() {
  const [deviceName, setDeviceName] = useState('')
  const [connected, setConnected] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [info, setInfo] = useState({})
  const [networks, setNetworks] = useState([])
  const [remembered, setRemembered] = useState(null)
  const charRef = useRef(null)
  const bufferRef = useRef('')

  useEffect(() => {
    if (navigator.bluetooth?.getDevices) {
      navigator.bluetooth.getDevices().then((ds) => {
        const inv = ds.find((d) => d.name && /^[0-9A-Z]{10,}$/.test(d.name))
        if (inv) setRemembered(inv)
      }).catch(() => {})
    }
  }, [])

  function parse(text) {
    bufferRef.current += text
    const buf = bufferRef.current
    const next = {}
    const ssid = buf.match(/SSID\s*:\s*(.+)/); if (ssid) next.ssid = ssid[1].trim()
    const status = buf.match(/STATUS\s*:\s*([\d,]+)/); if (status) next.status = status[1]
    const time = buf.match(/NOW TIME\s*:\s*([\d\- :]+)/); if (time) next.deviceTime = time[1].trim()
    const proc = buf.match(/process\s*:\s*(\d+)/); if (proc) next.process = proc[1]
    const mqtt = buf.match(/cusAppMqttprocess_flag\s*:\s*(\d+)/); if (mqtt) next.mqttFlag = mqtt[1]
    if (Object.keys(next).length) setInfo((p) => ({ ...p, ...next }))
    const nets = [...buf.matchAll(/\[([^\]]+)\]\[(-?\d+)\]\[2\.4G\]/g)]
      .map((m) => ({ ssid: m[1], rssi: Number(m[2]) }))
    if (nets.length) {
      const unique = [...new Map(nets.map((n) => [n.ssid, n])).values()]
        .sort((a, b) => b.rssi - a.rssi)
      setNetworks(unique)
    }
  }

  async function send(cmd) {
    if (!charRef.current) return
    await charRef.current.writeValueWithoutResponse(new TextEncoder().encode(cmd + '\r\n'))
  }

  async function attach(device) {
    setBusy(true); setMessage('Connecting to ' + (device.name || 'inverter') + '…')
    try {
      device.addEventListener('gattserverdisconnected', () => {
        setConnected(false); setMessage('Inverter disconnected. Reconnect when near it.')
      })
      const server = await device.gatt.connect()
      const service = await server.getPrimaryService(0x180b)
      const ch = await service.getCharacteristic(FF01)
      charRef.current = ch
      ch.addEventListener('characteristicvaluechanged', (e) => {
        parse(new TextDecoder().decode(e.target.value))
      })
      await ch.startNotifications()
      setDeviceName(device.name || 'Inverter')
      setConnected(true); setRemembered(device)
      bufferRef.current = ''
      setMessage('Connected. Reading inverter status…')
      await new Promise((r) => setTimeout(r, 600))
      await send('get_all')
      await new Promise((r) => setTimeout(r, 2500))
      await send('wifi_list')
      setMessage('Connected. Status and nearby Wi-Fi loaded.')
    } catch (e) {
      setMessage('Connection failed: ' + e.message + '. Stay near the inverter and try again.')
    } finally { setBusy(false) }
  }

  async function connectNew() {
    if (!navigator.bluetooth) { setMessage('Bluetooth needs Chrome on Android or desktop.'); return }
    try {
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true, optionalServices: [0x180b],
      })
      await attach(device)
    } catch (e) { setMessage('No device selected.') }
  }

  const signal = (rssi) => rssi >= -60 ? 'Strong' : rssi >= -75 ? 'Good' : 'Weak'

  return (
    <section>
      <h2>Connect your inverter</h2>
      <p className="muted">Bluetooth setup for hybrid inverters: check connection status and Wi-Fi. First time needs one tap near the inverter; after that Thermal Twin remembers it.</p>
      {!connected && remembered && (
        <button onClick={() => attach(remembered)} disabled={busy}>
          Reconnect to {remembered.name}
        </button>
      )}{' '}
      <button onClick={connectNew} disabled={busy}>
        {busy ? 'Connecting…' : connected ? 'Connect another inverter' : 'Connect inverter via Bluetooth'}
      </button>
      {message && <p>{message}</p>}
      {connected && (
        <>
          <div className="cards">
            <div className="card"><span>Inverter</span><strong>{deviceName}</strong></div>
            <div className="card"><span>Wi-Fi network</span><strong>{info.ssid || 'Reading…'}</strong></div>
            <div className="card"><span>Status</span><strong>{info.status || 'Reading…'}</strong></div>
            <div className="card"><span>Device clock</span><strong>{info.deviceTime || 'Reading…'}</strong></div>
          </div>
          <h3>Nearby Wi-Fi (2.4 GHz)</h3>
          {networks.length === 0 ? <p className="muted">Scanning…</p> : networks.map((n) => (
            <div className="row" key={n.ssid}><span>{n.ssid}</span><strong>{signal(n.rssi)} ({n.rssi} dBm)</strong></div>
          ))}
          <p className="muted">Live solar, battery and load readings come through the inverter Wi-Fi/cloud link — Bluetooth here handles setup and status.</p>
          <button onClick={async () => { bufferRef.current = ''; await send('get_all'); setTimeout(() => send('wifi_list'), 2500) }}>Refresh status</button>
        </>
      )}
    </section>
  )
}
