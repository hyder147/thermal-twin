export default function PaymentPanel(){
  const details=[
    {label:'Easypaisa',value:'03142614743',name:'Ali Haider'},
  ]
  return <section className="card">
    <h2>Pay and Activate</h2>
    <p>Pay plan amount, write your TT reference in payment note, send screenshot on WhatsApp. Plan activates after confirmation.</p>
    {details.map(d=><div key={d.label} className="row">
      <span><b>{d.label}</b><br/>{d.name}<br/>{d.value}</span>
      <button onClick={()=>navigator.clipboard.writeText(d.value)}>Copy number</button>
    </div>)}
    <p>Household Rs 999/mo. Pro Solar Rs 1,499/mo.</p>
    <ol>
      <li>Choose plan above, copy TT reference.</li>
      <li>Pay Easypaisa, write TT reference in note.</li>
      <li>Send screenshot on WhatsApp.</li>
      <li>We verify payment and activate your plan.</li>
    </ol>
    <a href="https://wa.me/923142614743?text=I%20paid%20for%20Thermal%20Twin.%20My%20reference%20is%20" target="_blank" rel="noreferrer"><button>Send payment screenshot on WhatsApp</button></a>
  </section>
}
