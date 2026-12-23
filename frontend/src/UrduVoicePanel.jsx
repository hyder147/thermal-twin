export default function UrduVoicePanel({result}){
  const saving=result?.dailySavingRs ? Math.round(result.dailySavingRs) : 0
  const text=`Aaj ka plan. Dopahar barah bajay washing machine aur motor chalain. Do bajay kamray thanday karain. Shaam chhay se das bajay AC kam chalain, peak rate hai. Aaj ki bachat taqreeban ${saving} rupay hai.`
  function speak(){
    const u=new SpeechSynthesisUtterance(text)
    const voices=speechSynthesis.getVoices()
    const v=voices.find(v=>/ur|hindi|en-in/i.test(v.lang)) || voices.find(v=>/en/i.test(v.lang))
    if(v)u.voice=v
    u.lang=v?.lang||'en-US'; u.rate=0.82; u.pitch=0.95
    speechSynthesis.cancel(); speechSynthesis.speak(u)
  }
  return <section className="card">
    <h2>Urdu Voice Plan</h2>
    <p>For parents. One tap, plan spoken.</p>
    <button onClick={speak}>Play Urdu plan</button>
    <button onClick={()=>speechSynthesis.cancel()}>Stop</button>
  </section>
}
