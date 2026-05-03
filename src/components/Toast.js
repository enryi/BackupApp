import React, { useState, useCallback, useRef } from 'react';
let _push = null;
export function toast(msg, type='info') { _push?.(msg, type); }

export default function Toast() {
  const [list, setList] = useState([]);
  const timers = useRef({});
  const remove = id => { clearTimeout(timers.current[id]); setList(p=>p.filter(t=>t.id!==id)); };
  _push = useCallback((msg, type) => {
    const id = Date.now();
    setList(p=>[...p, {id,msg,type}]);
    timers.current[id] = setTimeout(()=>remove(id), 4000);
  }, []);

  const dot = { success:'#22c55e', error:'#ef4444', info:'#3b82f6' };
  return (
    <div className="toast-root">
      {list.map(t=>(
        <div key={t.id} className={`toast toast-${t.type==='success'?'s':t.type==='error'?'e':'i'}`}>
          <div style={{ width:6, height:6, borderRadius:'50%', background:dot[t.type]||dot.info, flexShrink:0 }}/>
          <span className="toast-msg">{t.msg}</span>
          <button className="toast-x" onClick={()=>remove(t.id)}>
            <svg width="11" height="11" viewBox="0 0 11 11"><path d="M2 2l7 7M9 2l-7 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
          </button>
        </div>
      ))}
    </div>
  );
}
