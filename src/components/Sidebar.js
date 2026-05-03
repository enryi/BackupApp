import React from 'react';

const NAV = [
  { id:'dashboard', label:'Dashboard',    icon:<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.3"/><rect x="8" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.3"/><rect x="1" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.3"/><rect x="8" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.3"/></svg> },
  { id:'editor',    label:'Nuovo Job',    icon:<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg> },
  { id:'logs',      label:'Log',          icon:<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="2" y="1" width="10" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><path d="M4.5 4.5h5M4.5 7h5M4.5 9.5h3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg> },
  { id:'settings',  label:'Impostazioni', icon:<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="2" stroke="currentColor" strokeWidth="1.3"/><path d="M7 1.5v1M7 11.5v1M1.5 7h1M11.5 7h1M3.1 3.1l.7.7M10.2 10.2l.7.7M10.9 3.1l-.7.7M3.8 10.2l-.7.7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg> },
];

export default function Sidebar({ page, onNavigate, jobCount }) {
  return (
    <div className="sidebar">
      <div style={{ padding:'14px 14px 6px', fontSize:10, fontWeight:600, color:'#2c3040', textTransform:'uppercase', letterSpacing:'.8px' }}>Menu</div>
      <nav style={{ flex:1, overflow:'hidden' }}>
        {NAV.map(item => {
          const active = page===item.id || (item.id==='editor' && page==='editor');
          return (
            <button key={item.id} onClick={()=>onNavigate(item.id)} style={{
              width:'100%', display:'flex', alignItems:'center', gap:9,
              padding:'8px 14px', border:'none',
              background: active ? '#1d2030' : 'transparent',
              color: active ? '#d4d8e8' : '#7a8499',
              borderLeft: `2px solid ${active ? '#3b82f6' : 'transparent'}`,
              fontFamily:'inherit', fontSize:12, fontWeight: active?500:400,
              cursor:'pointer', textAlign:'left', transition:'all .1s',
              whiteSpace:'nowrap', overflow:'hidden',
            }}
              onMouseEnter={e=>{ if(!active){ e.currentTarget.style.background='#161820'; e.currentTarget.style.color='#adb5c4'; } }}
              onMouseLeave={e=>{ if(!active){ e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#7a8499'; } }}
            >
              <span style={{ flexShrink:0, lineHeight:0 }}>{item.icon}</span>
              <span style={{ flex:1, overflow:'hidden', textOverflow:'ellipsis' }}>{item.label}</span>
              {item.id==='dashboard' && jobCount>0 &&
                <span style={{ fontSize:10, color:'#7a8499', background:'#1d2030', padding:'1px 5px', borderRadius:4, flexShrink:0 }}>{jobCount}</span>}
            </button>
          );
        })}
      </nav>
      <div style={{ padding:'10px 14px', borderTop:'1px solid #1a1d24', fontSize:10, color:'#232631', fontFamily:'Consolas,monospace', lineHeight:1.7, overflow:'hidden' }}>
        BackupMaster v1.0<br/>Electron · Windows
      </div>
    </div>
  );
}
