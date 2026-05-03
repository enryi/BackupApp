import React from 'react';
export default function TitleBar() {
  const api = window.electronAPI;
  return (
    <div className="titlebar">
      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <rect x="1" y="3" width="14" height="10" rx="1.5" stroke="#3b82f6" strokeWidth="1.4"/>
          <path d="M4 7h8M4 9.5h5" stroke="#3b82f6" strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
        <span style={{ fontSize:12, fontWeight:600, color:'#7a8499', letterSpacing:'.2px' }}>BackupMaster</span>
        <span style={{ fontSize:10, color:'#2c3040', fontFamily:'Consolas,monospace' }}>1.0</span>
      </div>
      <div style={{ display:'flex', WebkitAppRegion:'no-drag' }}>
        {[
          { ch:'—', danger:false, fn: ()=>api?.minimize() },
          { ch:'⊡', danger:false, fn: ()=>api?.maximize() },
          { ch:'✕', danger:true,  fn: ()=>api?.close() },
        ].map((b,i)=>(
          <button key={i} onClick={b.fn} style={{
            width:40, height:36, border:'none', background:'transparent',
            color:'#3d4455', cursor:'pointer', fontSize: b.danger?10:13, fontFamily:'inherit',
            transition:'all .1s'
          }}
            onMouseEnter={e=>{ e.currentTarget.style.background=b.danger?'#c0392b':'#1d2030'; e.currentTarget.style.color='#fff'; }}
            onMouseLeave={e=>{ e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#3d4455'; }}
          >{b.ch}</button>
        ))}
      </div>
    </div>
  );
}
