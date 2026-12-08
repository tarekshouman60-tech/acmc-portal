import React, { useEffect, useState } from 'react'
import { api, fmtDate } from '../api.js'

const inp = {width:'100%',border:'1px solid #dde3ec',borderRadius:6,padding:'8px 11px',fontSize:13,fontFamily:'inherit',outline:'none'}
const FL = ({label,children}) => <div><label style={{display:'block',fontSize:11,fontWeight:600,color:'#4a5a70',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:4}}>{label}</label>{children}</div>

export default function AssistantAccounts() {
  const [assistants, setAssistants] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({full_name:'',email:'',username:'',phone:'',password:''})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editId, setEditId] = useState(null)
  const EMPTY = {full_name:'',email:'',username:'',phone:'',password:''}

  useEffect(() => { api.assistants().then(setAssistants) }, [])

  async function save() {
    if (!form.full_name || !form.email || (!editId && (!form.username || !form.password))) { setError('Name, email'+(editId?'':', username and password')+' are required'); return }
    setSaving(true); setError('')
    try {
      if (editId) { const d={...form}; if (!d.password) delete d.password; await api.updateAssistant(editId, d) } else await api.createAssistant(form)
      const fresh = await api.assistants(); setAssistants(fresh)
      setShowForm(false); setEditId(null)
      setForm({full_name:'',email:'',username:'',phone:'',password:''})
    } catch(e) { setError(e.message) } finally { setSaving(false) }
  }

  async function remove(acc) {
    if (!window.confirm(`Permanently delete the account for ${acc.full_name}? This cannot be undone.`)) return
    try { await api.deleteAssistant(acc.id); const fresh = await api.assistants(); setAssistants(fresh) }
    catch(e) { window.alert(e.message) }
  }

  async function toggle(id) {
    await api.toggleAssistant(id)
    const fresh = await api.assistants(); setAssistants(fresh)
  }

  return (
    <div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:700}}>Staff Doctor Accounts</h1>
          <p style={{color:'#4a5a70',fontSize:13,marginTop:3}}>{assistants.length} registered staff doctor{assistants.length!==1?'s':''}</p>
        </div>
        <button onClick={()=>{setEditId(null);setForm(EMPTY);setError('');setShowForm(true)}} style={{padding:'9px 18px',borderRadius:7,border:'none',background:'#155eef',color:'#fff',cursor:'pointer',fontSize:13,fontWeight:600}}>+ Add Staff Doctor</button>
      </div>

      {showForm && (
        <div style={{background:'#fff',border:'1px solid #e7ebf1',boxShadow:'0 2px 6px rgba(15,23,42,.06),0 14px 32px -12px rgba(21,94,239,.28)',borderRadius:14,padding:20,marginBottom:14}}>
          <div style={{fontWeight:600,fontSize:13,marginBottom:14}}>{editId?'Edit account':'New Staff Doctor Account'}</div>
          {error && <div style={{background:'#ffe4e6',color:'#e11d48',borderRadius:6,padding:'9px 13px',fontSize:13,marginBottom:12}}>{error}</div>}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:13,marginBottom:13}}>
            <FL label="Full name *"><input style={inp} value={form.full_name} onChange={e=>setForm(f=>({...f,full_name:e.target.value}))} placeholder="Full name"/></FL>
            <FL label="Email *"><input style={inp} type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="staff.doctor@acmc.eg"/></FL>
            <FL label="Username *"><input style={inp} autoCapitalize="none" value={form.username} onChange={e=>setForm(f=>({...f,username:e.target.value}))} placeholder="Login username"/></FL>
            <FL label="Mobile"><input style={inp} value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))}/></FL>
            <FL label={editId?"New password (leave blank to keep)":"Password *"}><input style={inp} type="password" value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))} placeholder="Temporary password"/></FL>
          </div>
          <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
            <button onClick={()=>{setShowForm(false);setEditId(null)}} style={{padding:'8px 16px',borderRadius:6,border:'1px solid #dde3ec',background:'transparent',cursor:'pointer',fontSize:13}}>Cancel</button>
            <button onClick={save} disabled={saving} style={{padding:'8px 18px',borderRadius:6,border:'none',background:'#155eef',color:'#fff',cursor:'pointer',fontSize:13,fontWeight:600}}>{saving?'Saving…':(editId?'Save changes':'Create Account')}</button>
          </div>
        </div>
      )}

      <div style={{background:'#fff',border:'1px solid #e7ebf1',boxShadow:'0 2px 6px rgba(15,23,42,.06),0 14px 32px -12px rgba(21,94,239,.28)',borderRadius:14,overflow:'hidden'}}>
        {assistants.length===0
          ? <div style={{padding:32,textAlign:'center',color:'#8898aa',fontSize:13}}>No staff doctor accounts yet.</div>
          : <table style={{width:'100%',borderCollapse:'collapse'}}>
              <thead><tr style={{background:'#f7f9fc'}}>
                {['Name','Username','Email','Mobile','Joined','Status','Action'].map(h=>(
                  <th key={h} style={{padding:'9px 16px',textAlign:'left',fontSize:10.5,fontWeight:700,color:'#8898aa',textTransform:'uppercase',letterSpacing:'.05em',borderBottom:'1px solid #dde3ec'}}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {assistants.map(r=>(
                  <tr key={r.id}>
                    <td style={{padding:'11px 16px',fontSize:13,fontWeight:500,borderBottom:'1px solid #f0f4f8'}}>{r.full_name}</td>
                    <td style={{padding:'11px 16px',fontSize:12.5,color:'#4a5a70',borderBottom:'1px solid #f0f4f8'}}>{r.username||'—'}</td>
                    <td style={{padding:'11px 16px',fontSize:12.5,color:'#4a5a70',borderBottom:'1px solid #f0f4f8'}}>{r.email}</td>
                    <td style={{padding:'11px 16px',fontSize:12.5,color:'#4a5a70',borderBottom:'1px solid #f0f4f8'}}>{r.phone||'—'}</td>
                    <td style={{padding:'11px 16px',fontSize:12,color:'#8898aa',borderBottom:'1px solid #f0f4f8'}}>{fmtDate(r.created_at)}</td>
                    <td style={{padding:'11px 16px',borderBottom:'1px solid #f0f4f8'}}>
                      <span style={{background:r.is_active?'#d1fae5':'#ffe4e6',color:r.is_active?'#059669':'#e11d48',fontSize:11,fontWeight:600,padding:'2px 9px',borderRadius:20}}>{r.is_active?'ACTIVE':'INACTIVE'}</span>
                    </td>
                    <td style={{padding:'11px 16px',borderBottom:'1px solid #f0f4f8'}}>
                      <button onClick={()=>{setEditId(r.id);setForm({full_name:r.full_name||'',email:r.email||'',username:r.username||'',phone:r.phone||'',password:''});setError('');setShowForm(true);window.scrollTo(0,0)}} style={{padding:'5px 12px',borderRadius:5,border:'1px solid #dde3ec',background:'#fff',cursor:'pointer',fontSize:12,fontWeight:500,marginRight:6}}>Edit</button>
                      <button onClick={()=>toggle(r.id)} style={{padding:'5px 12px',borderRadius:5,border:'1px solid #dde3ec',background:'#fff',cursor:'pointer',fontSize:12,fontWeight:500,color:r.is_active?'#e11d48':'#059669'}}>
                        {r.is_active?'Deactivate':'Activate'}
                      </button>
                      <button onClick={()=>remove(r)} style={{padding:'5px 12px',borderRadius:5,border:'1px solid #fecdd3',background:'#fff',cursor:'pointer',fontSize:12,fontWeight:500,color:'#e11d48',marginLeft:6}}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
        }
      </div>
    </div>
  )
}
