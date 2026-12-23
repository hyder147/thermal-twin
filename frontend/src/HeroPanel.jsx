export default function HeroPanel({result,form}){
  const saving=result?.dailySavingRs ? Math.round(result.dailySavingRs) : 0
  const monthly=result?.monthlySavingRs ? Math.round(result.monthlySavingRs) : saving*30
  const bill=result?.dailyCostNormalRs ? Math.round(Math.max(0,result.dailyCostNormalRs)*30) : 0
  return <section className="hero">
    <div>
      <p className="eyebrow">Today plan ready</p>
      <h2>Save Rs {saving.toLocaleString()} today</h2>
      <p>About Rs {monthly.toLocaleString()} this month if you follow Twin plan.</p>
      <div className="heroStats">
        <span>Bill estimate Rs {bill.toLocaleString()}</span>
        <span>{form?.solarKw||0} kW solar</span>
        <span>{form?.acCount||0} AC</span>
        <span>Peak 6-10 PM avoid</span>
      </div>
    </div>
    <div className="heroOrb"><span>{saving}</span><small>Rs/day</small></div>
  </section>
}
