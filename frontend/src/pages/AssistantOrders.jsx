import React, { useEffect, useState } from 'react'
import { api, fmtDate, fmtDateTime } from '../api.js'
import MessageThread from '../components/MessageThread.jsx'

const TYPE_META = {
  sim:      { label:'SIM', bg:'#dce9ff', color:'#0c447c' },
  clinical: { label:'CLN', bg:'#c9f7ee', color:'#085041' },
}

function Field({ label, value }) {
  if (value === null || value === undefined || value === '') return null
  return (
    <div style={{background:'#f7f9fc',borderRadius:6,padding:'8px 11px'}}>
      <div style={{fontSize:10,color:'#8898aa',marginBottom:2,textTransform:'uppercase',letterSpacing:'.03em'}}>{label}</div>
      <div style={{fontSize:12.5,fontWeight:500,whiteSpace:'pre-wrap'}}>{value}</div>
    </div>
  )
}

// Read-only summary of what the referring doctor actually ordered.
function OrderDetail({ type, d }) {
  const list = v => Array.isArray(v) ? v.join(', ') : v
  const rows = type === 'sim' ? [
    ['Requested sim date', d.sim_date_requested && fmtDate(d.sim_date_requested)],
    ['Positioning', d.positioning], ['Fixation', d.fixation], ['Shielding', list(d.shields)],
    ['Bolus', d.bolus==='Yes'&&d.bolus_thickness ? `Yes · ${d.bolus_thickness}mm` : d.bolus],
    ['CT contrast', d.ct_contrast], ['CT slice', d.ct_slice_thickness && d.ct_slice_thickness+'mm'],
    ['Scan region', d.ct_scan_region], ['4D-CT', d.ct_4d], ['SGRT', d.sgrt], ['Respiratory gating', d.rpm],
    ['MRI-sim', d.mri], ['PET-CT sim', d.pet_ct], ['Special prep', list(d.special_orders)],
  ] : [
    ['Prescription', d.prescription_text],
    ['Dose / fractions', d.total_dose_gy && `${d.total_dose_gy} Gy / ${d.fractions||'?'} fx`],
    ['Technique', d.technique], ['Treatment site / target', d.treatment_site],
    ['Intent', d.intent], ['Sequence', d.sequence], ['SGRT', d.sgrt], ['DIBH', d.dibh], ['IGRT', d.igrt],
    ['Clinical history', d.clinical_history], ['Special instructions', d.special_instructions],
  ]
  return (
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:8,marginBottom:6}}>
      {rows.map(([l,v]) => <Field key={l} label={l} value={v}/>)}
    </div>
  )
}

export default function AssistantOrders({ navigate }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState('new')   // new | received | all
  const [type, setType] = useState('all')   // all | sim | clinical
  const [openKey, setOpenKey] = useState(null)
  const [detail, setDetail] = useState(null)
  const [flagged, setFlagged] = useState(new Set())

  function load() {
    api.assistantOrders().then(d => { setOrders(d); setLoading(false) }).catch(e => { setError(e.message); setLoading(false) })
    api.unreadMessageCount().then(d => setFlagged(new Set((d.by_order||[]).map(r=>`${r.order_type}:${r.order_id}`)))).catch(()=>{})
  }
  useEffect(load, [])

  async function open(o) {
    const key = `${o.type}:${o.id}`
    if (openKey === key) { setOpenKey(null); setDetail(null); return }
    setOpenKey(key); setDetail(null)
    try {
      setDetail(o.type === 'sim' ? await api.getSimOrder(o.id) : await api.getClinicalOrder(o.id))
    } catch(e) { setError(e.message) }
  }

  async function markReceived(o) {
    try {
      await api.assistantReceiveOrder(o.type, o.id)
      setOrders(os => os.map(x => x.type===o.type && x.id===o.id ? {...x, assistant_received_at: new Date().toISOString()} : x))
    } catch(e) { setError(e.message) }
  }

  const newCount = orders.filter(o => !o.assistant_received_at).length
  const shown = orders
    .filter(o => type === 'all' || o.type === type)
    .filter(o => view === 'all' ? true : view === 'new' ? !o.assistant_received_at : !!o.assistant_received_at)

  const pill = (active) => ({padding:'6px 14px',borderRadius:20,border:'1px solid #dde3ec',background:active?'#155eef':'#fff',
    color:active?'#fff':'#4a5a70',cursor:'pointer',fontSize:12.5,fontWeight:500})

  return (
    <div>
      <div style={{marginBottom:20}}>
        <h1 style={{fontSize:22,fontWeight:700}}>Incoming Orders</h1>
        <p style={{color:'#4a5a70',fontSize:13,marginTop:3}}>Simulation and clinical orders from all referring doctors. Open an order to review it and discuss it with the referring doctor.</p>
      </div>

      <div style={{display:'flex',gap:8,marginBottom:10,flexWrap:'wrap'}}>
        {[['new',`New (${newCount})`],['received','Received'],['all','All']].map(([v,l]) =>
          <button key={v} onClick={()=>setView(v)} style={pill(view===v)}>{l}</button>)}
        <span style={{width:12}}/>
        {[['all','All types'],['sim','Simulation'],['clinical','Clinical']].map(([v,l]) =>
          <button key={v} onClick={()=>setType(v)} style={pill(type===v)}>{l}</button>)}
      </div>

      {error && <div style={{background:'#ffe4e6',color:'#e11d48',border:'1px solid #fecdd3',borderRadius:7,padding:'10px 14px',fontSize:13,marginBottom:12}}>{error}</div>}

      <div style={{background:'#fff',border:'1px solid #e7ebf1',boxShadow:'0 2px 6px rgba(15,23,42,.06),0 14px 32px -12px rgba(21,94,239,.28)',borderRadius:14,overflow:'hidden'}}>
        {loading ? <div style={{padding:40,textAlign:'center',color:'#8898aa',fontSize:13}}>Loading…</div>
        : shown.length === 0 ? <div style={{padding:40,textAlign:'center',color:'#8898aa',fontSize:13}}>{view==='new' ? 'No new orders — you\'re all caught up.' : 'No orders found.'}</div>
        : shown.map(o => {
          const key = `${o.type}:${o.id}`
          const isOpen = openKey === key
          const tm = TYPE_META[o.type]
          return (
            <div key={key} style={{borderBottom:'1px solid #f0f4f8'}}>
              <div onClick={()=>open(o)} style={{display:'flex',alignItems:'center',gap:12,padding:'12px 16px',cursor:'pointer',background:isOpen?'#f7f9fc':'#fff',flexWrap:'wrap'}}>
                <span style={{background:tm.bg,color:tm.color,fontSize:10.5,fontWeight:700,padding:'2px 8px',borderRadius:12}}>{tm.label}</span>
                <span style={{fontFamily:'monospace',fontSize:12,color:'#4a5a70'}}>{o.order_ref}</span>
                <div style={{flex:1,minWidth:160}}>
                  <div style={{fontSize:13,fontWeight:600}}>{o.patient}{flagged.has(key) && <span title="Urgent unread message" style={{marginLeft:6}}>🚩</span>}</div>
                  <div style={{fontSize:11.5,color:'#8898aa'}}>{o.doctor}{o.doctor_phone ? ` · ${o.doctor_phone}` : ''}{o.diagnosis ? ` · ${o.diagnosis}` : ''}</div>
                </div>
                <span style={{fontSize:11.5,color:'#8898aa'}}>{fmtDateTime(o.created_at)}</span>
                {o.assistant_received_at
                  ? <span style={{fontSize:11,fontWeight:600,color:'#059669',background:'#d1fae5',padding:'3px 10px',borderRadius:20}}>✓ Received</span>
                  : <button onClick={e=>{e.stopPropagation();markReceived(o)}}
                      style={{padding:'5px 12px',borderRadius:6,border:'none',background:'#155eef',color:'#fff',cursor:'pointer',fontSize:12,fontWeight:600}}>Mark received</button>}
              </div>
              {isOpen && (
                <div style={{padding:'4px 16px 16px',background:'#f7f9fc'}}>
                  {!detail ? <div style={{padding:16,color:'#8898aa',fontSize:13}}>Loading order…</div> : <>
                    <div style={{display:'flex',justifyContent:'flex-end',marginBottom:8}}>
                      <button onClick={()=>navigate(o.type==='sim'?'sim-order':'clinical-order',{patientId:o.patient_id})}
                        style={{padding:'6px 14px',borderRadius:6,border:'1px solid #155eef',background:'#fff',color:'#155eef',cursor:'pointer',fontSize:12.5,fontWeight:600}}>
                        ✏️ Edit order
                      </button>
                    </div>
                    <OrderDetail type={o.type} d={detail}/>
                    <MessageThread orderType={o.type} orderId={o.id} title={`Discussion with ${o.doctor}`}/>
                  </>}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
