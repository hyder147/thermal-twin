import { useEffect, useState } from 'react'
const DEFAULT_ROOMS=['Lounge','Master Bedroom','Kitchen','Study','Utility']
const DEFAULT_DEVICES=[
 {name:'Lounge AC',room:'Lounge',watts:450,type:'AC'},
 {name:'TV + Router',room:'Lounge',watts:250,type:'TV'},
 {name:'Master Bed AC',room:'Master Bedroom',watts:444,type:'AC'},
 {name:'Kitchen Microwave',room:'Kitchen',watts:1200,type:'Microwave'},
 {name:'Fridge',room:'Kitchen',watts:180,type:'Fridge'},
 {name:'Study PC',room:'Study',watts:380,type:'PC'},
 {name:'Water Pump',room:'Utility',watts:750,type:'Pump'},
]
export default function AutoHousePanel(){
  const [devices,setDevices]=useState(()=>JSON.parse(localStorage.getItem('tt-auto-devices')||JSON.stringify(DEFAULT_DEVICES)))
  const [off,setOff]=useState({})
  const [form,setForm]=useState({name:'',room:'Lounge',watts:200,type:'Device'})
  useEffect(()=>{localStorage.setItem('tt-auto-devices',JSON.stringify(devices))},[devices])
  const rooms=[...new Set([...DEFAULT_ROOMS,...devices.map(d=>d.room)])]
  const total=devices.filter(d=>!off[d.name]).reduce((a,d)=>a+Number(d.watts),0)
  const add=()=>{ if(!form.name.trim())return; setDevices([...devices,{...form,watts:Number(form.watts)}]); setForm({...form,name:''}) }
  const color=w=>w>=1000?'#ef4444':w>=500?'#f59e0b':'#22c55e'
  return <section className="card">
    <h2>Auto House — Built From Your Devices</h2>
    <p>Add device + room once. House builds itself. Smart devices will auto-detect after account link.</p>
    <p><b>Total load now: {total} W</b></p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12}}>
      {rooms.map(room=>{const list=devices.filter(d=>d.room===room); const sum=list.filter(d=>!off[d.name]).reduce((a,d)=>a+Number(d.watts),0)
        return <div key={room} className="mini" style={{minHeight:150}}>
          <h3>{room}</h3><p>{sum} W</p>
          {list.length===0 && <p>No device yet</p>}
          {list.map(d=><div key={d.name} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}>
            <span><span style={{display:'inline-block',width:10,height:10,borderRadius:99,background:off[d.name]?'#9ca3af':color(d.watts)}}></span> {d.name} {d.watts}W</span>
            <button disabled={d.type==='Fridge'} onClick={()=>setOff({...off,[d.name]:!off[d.name]})}>{d.type==='Fridge'?'Locked':off[d.name]?'Simulate on':'Simulate off'}</button>
          </div>)}
        </div>})}
    </div>
    <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:12}}>
      <input placeholder="Device name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} />
      <select value={form.room} onChange={e=>setForm({...form,room:e.target.value})}>{DEFAULT_ROOMS.map(r=><option key={r}>{r}</option>)}</select>
      <input type="number" value={form.watts} onChange={e=>setForm({...form,watts:e.target.value})} style={{width:90}} />
      <button onClick={add}>Add device</button>
    </div>
  </section>
}
