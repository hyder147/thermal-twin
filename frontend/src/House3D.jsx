import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

export default function House3D({ devices, off, onToggle, mode, solarKw, batteryPct, peak }) {
  const mountRef = useRef(null)
  const stateRef = useRef({ devices, off, onToggle, mode, solarKw, batteryPct, peak })
  stateRef.current = { devices, off, onToggle, mode, solarKw, batteryPct, peak }

  useEffect(() => {
    const mount = mountRef.current
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xeef3f7)
    const camera = new THREE.PerspectiveCamera(38, mount.clientWidth / 560, 0.1, 100)
    camera.position.set(11.5, 9, 12.5)
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(mount.clientWidth, 560)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    mount.appendChild(renderer.domElement)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.target.set(0, 2.3, 0)
    controls.maxPolarAngle = Math.PI / 2.05
    controls.minDistance = 8; controls.maxDistance = 24

    scene.add(new THREE.HemisphereLight(0xffffff, 0xd6c7b2, 1.15))
    const sun = new THREE.DirectionalLight(0xfff2d9, 2.2)
    sun.position.set(9, 15, 8); sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    scene.add(sun)

    const house = new THREE.Group(); scene.add(house)
    const mat = (c, r = .75, m = .04) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m })
    const box = (w,h,d,x,y,z,c,r,m,parent=house) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat(c,r,m))
      mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true
      parent.add(mesh); return mesh
    }
    const cyl = (rt,rb,h,x,y,z,c,parent=house) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24), mat(c,.55,.15))
      mesh.position.set(x,y,z); mesh.castShadow = true; parent.add(mesh); return mesh
    }

    // Structure
    box(8.8,.28,6.8,0,-.14,0,0x64748b)
    box(8.3,.1,6.3,0,.05,0,0xc9a06c)
    box(8.3,2.7,.16,0,1.4,-3.05,0xf1f5f9)
    box(.16,2.7,6.3,-4.07,1.4,0,0xe8edf2)
    box(.14,2.35,3.7,.25,1.22,-.7,0xdbe3ea)
    box(3.9,2.35,.14,2.2,1.22,-.7,0xdbe3ea)
    box(8.4,.2,6.4,0,2.82,0,0xd7dee6)
    box(8.3,2.5,.16,0,4.17,-3.05,0xf1f5f9)
    box(.16,2.5,6.3,-4.07,4.17,0,0xe8edf2)
    box(.14,2.3,4.5,.2,4.07,-.8,0xdbe3ea)
    box(8.5,.2,6.5,0,5.52,0,0x475569)

    // Solar, inverter, battery
    const panels=[]
    for(let i=0;i<3;i++) for(let j=0;j<2;j++){
      const p=box(1.28,.07,1.12,-2.85+i*1.42,5.78,-1.45+j*1.32,0x1d4ed8,.28,.45)
      p.rotation.x=-.16; panels.push(p)
      box(1.34,.03,.05,-2.85+i*1.42,5.83,-1.45+j*1.32,0x93c5fd,.3,.4)
    }
    box(.72,.95,.36,2.05,6.08,-1.55,0xf8fafc,.4,.2)
    box(.42,.28,.03,2.05,6.22,-1.35,0x0f172a,.3,.2)
    box(1.15,.88,.68,3.25,6.05,-1.55,0x14532d,.45,.2)
    for(let i=0;i<5;i++) box(.14,.55,.03,2.85+i*.2,6.05,-1.19,0x22c55e,.35,.1)

    // Furniture / rooms
    box(2.25,.55,.95,-2.25,.42,1.55,0xe7e5e4) // sofa
    box(2.25,.65,.22,-2.25,.82,1.95,0xd6d3d1)
    box(1.15,.12,.6,-2.25,.28,.55,0x92400e) // table
    box(2.15,.55,1.85,-2.25,3.22,-1.25,0xf8fafc) // bed
    box(2.15,.18,1.15,-2.25,3.55,-.85,0x94a3b8)
    box(.75,.16,.45,-2.85,3.58,-2.05,0xffffff); box(.75,.16,.45,-1.65,3.58,-2.05,0xffffff)
    box(1.9,.1,.9,2.25,3.62,-1.95,0xb45309) // desk
    box(.12,.72,.8,1.45,3.25,-1.95,0x78350f); box(.12,.72,.8,3.05,3.25,-1.95,0x78350f)
    box(.62,.72,.62,2.25,3.28,-1.15,0x334155) // chair
    box(2.7,.9,.75,2.35,.55,-2.55,0xe2e8f0) // kitchen counter
    box(2.7,.08,.82,2.35,1.03,-2.55,0xf8fafc)
    box(1.55,.08,.95,2.2,.78,1.35,0xd6a15f) // dining
    for(const [x,z] of [[1.55,.75],[2.85,.75],[1.55,1.95],[2.85,1.95]]) box(.42,.75,.42,x,.42,z,0xe7e5e4)
    cyl(.34,.38,.95,3.45,1.15,1.65,0xe2e8f0) // geyser
    // stairs
    for(let i=0;i<7;i++) box(.95,.14,.42,-.15,.25+i*.36,1.55-i*.42,0xd6a15f)

    // Appliance meshes keyed by dashboard names
    const applianceDefs = {
      'Lounge AC':[1.55,.34,.36,-2.25,2.28,-2.82,0xf8fafc],
      'Master Bed AC':[1.55,.34,.36,-2.25,5.0,-2.82,0xf8fafc],
      'Kitchen Microwave':[.72,.46,.52,2.65,1.32,-2.55,0x1f2937],
      'Water Pump':[1.05,.78,.9,3.35,.5,1.65,0x2563eb],
      'Fridge':[.95,1.85,.88,1.05,1.0,-2.5,0xb6c2cf],
      'TV + Router':[1.85,.98,.12,-2.25,1.25,-2.88,0x0f172a],
      'Study PC':[1.15,.68,.14,2.25,4.05,-2.18,0x0f172a],
    }
    const indicators={}
    Object.entries(applianceDefs).forEach(([name,[w,h,d,x,y,z,c]])=>{
      const mesh=box(w,h,d,x,y,z,c,.42,.22); mesh.name=name
      const dot=new THREE.Mesh(new THREE.SphereGeometry(.15,20,20),
        new THREE.MeshBasicMaterial({color:0x22c55e}))
      dot.position.set(0,h/2+.25,.15); dot.name=name; mesh.add(dot)
      indicators[name]={mesh,dot}
    })
    // fans
    const fans=[]
    for(const [x,y,z] of [[-2.25,2.58,.35],[-2.25,5.3,-.7]]){
      const fan=new THREE.Group(); fan.position.set(x,y,z); house.add(fan)
      for(let i=0;i<3;i++){const blade=box(1.15,.035,.18,0,0,0,0xf8fafc,.5,.05,fan); blade.rotation.y=i*Math.PI*2/3}
      fans.push(fan)
    }

    // Animated flow paths
    const flowDefs=[
      {pts:[[-1.4,5.85,-1.4],[.6,5.9,-1.5],[2.05,6.0,-1.5]],color:0xfacc15,key:'solar'},
      {pts:[[3.25,5.7,-1.2],[3.85,4.4,.1],[3.85,2.9,.4],[1.2,2.72,-.4],[-2.2,2.45,-2.5]],color:0x22c55e,key:'battery'},
      {pts:[[4.35,1.1,2.3],[3.9,1.2,1.7],[2.6,1.35,-1.8],[.2,1.7,-2.5],[-2.2,2.25,-2.7]],color:0xf97316,key:'grid'},
      {pts:[[2.05,5.65,-1.4],[2.2,4.5,-1.9],[2.25,4.15,-2.1]],color:0x22c55e,key:'battery'},
      {pts:[[3.85,2.9,.4],[2.4,1.5,-2.2],[1.1,1.2,-2.4]],color:0x22c55e,key:'battery'},
    ]
    const flows=flowDefs.map(def=>{
      const curve=new THREE.CatmullRomCurve3(def.pts.map(p=>new THREE.Vector3(...p)))
      const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,64,.035,8),
        new THREE.MeshBasicMaterial({color:def.color,transparent:true,opacity:.32}))
      house.add(tube)
      const dots=[]
      for(let i=0;i<7;i++){
        const dot=new THREE.Mesh(new THREE.SphereGeometry(.075,14,14),
          new THREE.MeshBasicMaterial({color:def.color}))
        house.add(dot); dots.push(dot)
      }
      return {...def,curve,tube,dots}
    })

    const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2()
    const onClick=e=>{
      const rect=renderer.domElement.getBoundingClientRect()
      pointer.x=((e.clientX-rect.left)/rect.width)*2-1
      pointer.y=-((e.clientY-rect.top)/rect.height)*2+1
      raycaster.setFromCamera(pointer,camera)
      const hits=raycaster.intersectObjects(Object.values(indicators).flatMap(v=>[v.mesh,v.dot]),true)
      if(hits.length && hits[0].object.name) stateRef.current.onToggle(hits[0].object.name)
    }
    renderer.domElement.addEventListener('click',onClick)

    let raf, t=0
    const animate=()=>{
      raf=requestAnimationFrame(animate); t+=.008
      const s=stateRef.current
      fans.forEach((f,i)=>{f.rotation.y+=i?.12:.16})
      Object.entries(indicators).forEach(([name,{dot}])=>{
        const isOff=s.off[name]
        dot.visible=!isOff
        dot.material.color.set(s.peak?0xef4444:0x22c55e)
        const scale=1+Math.sin(t*8)*.12; dot.scale.setScalar(scale)
      })
      flows.forEach((f,fi)=>{
        const active=f.key==='solar'?(s.mode!=='none'&&s.solarKw>.05)
          :f.key==='battery'?(s.mode==='hybrid'&&s.batteryPct>15):true
        f.tube.visible=active
        f.dots.forEach((dot,i)=>{
          dot.visible=active
          if(active) dot.position.copy(f.curve.getPointAt((t*.55+i/7+fi*.13)%1))
        })
      })
      panels.forEach(p=>{p.material.emissive=new THREE.Color(s.solarKw>.05?0x1e3a8a:0x000000)})
      controls.update(); renderer.render(scene,camera)
    }
    animate()
    const onResize=()=>{
      camera.aspect=mount.clientWidth/560; camera.updateProjectionMatrix()
      renderer.setSize(mount.clientWidth,560)
    }
    addEventListener('resize',onResize)
    return ()=>{
      cancelAnimationFrame(raf); removeEventListener('resize',onResize)
      renderer.domElement.removeEventListener('click',onClick)
      controls.dispose(); renderer.dispose(); mount.removeChild(renderer.domElement)
    }
  }, [])

  return <div ref={mountRef} style={{width:'100%',height:560,borderRadius:20,overflow:'hidden'}}/>
}
