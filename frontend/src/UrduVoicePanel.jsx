export default function UrduVoicePanel({result}){
  const saving=result?.dailySavingRs ? Math.round(result.dailySavingRs) : 0
  const text=`Aaj ka plan. Dopahar barah bajay washing machine aur motor chalain. Do bajay kamray thanday karain. Shaam chhay se das bajay AC kam chalain, peak rate hai. Aaj ki bachat taqreeban ${saving} rupay hai.`
  function speak(){
    const u=new SpeechSynthesisUtterance(text)
    u.lang='ur-PK'; u.rate=0.9
    speechSynthesis.cancel(); speechSynthesis.speak(u)
  }
  return <section className="card">
    <h2>Urdu Voice Plan</h2>
    <p>For parents. One tap, plan spoken.</p>
    <button onClick={speak}>Play Urdu plan</button>
    <button onClick={()=>speechSynthesis.cancel()}>Stop</button>
  </section>
}
