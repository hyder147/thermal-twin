export default function WhatsAppPlanPanel({result}){
  const saving=result?.dailySavingRs ? Math.round(result.dailySavingRs) : 0
  const text=[
    'Thermal Twin plan for today:',
    '12 PM: Run washing machine and water pump on solar.',
    '2 PM: Pre-cool rooms before peak tariff.',
    '6-10 PM: Coast AC, avoid heavy loads, peak rate time.',
    saving?`Estimated saving today: Rs ${saving}.`:'Open Thermal Twin for today saving estimate.',
    'Check bill proof in app.'
  ].join('\n')
  const url=`https://wa.me/?text=${encodeURIComponent(text)}`
  return <section className="card">
    <h2>WhatsApp Daily Plan</h2>
    <p>Send today plan to family in one tap.</p>
    <pre style={{whiteSpace:'pre-wrap'}}>{text}</pre>
    <a href={url} target="_blank" rel="noreferrer"><button>Send on WhatsApp</button></a>
  </section>
}
