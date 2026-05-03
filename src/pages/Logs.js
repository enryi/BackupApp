import React, { useState } from 'react';

const trashIc  = <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 3h8M5 3V2h2v1M4.5 3v6M7.5 3v6M3 3l.5 7h5L9 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const folderIc = <svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M1 3.5A1 1 0 012 2.5h2.5L6 4h4a1 1 0 011 1v4a1 1 0 01-1 1H2a1 1 0 01-1-1V3.5z" stroke="currentColor" strokeWidth="1.2"/></svg>;
const OkIc     = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5" stroke="#22c55e" strokeWidth="1.3"/><path d="M3.5 6l2 2 3-3" stroke="#22c55e" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const ErrIc    = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5" stroke="#ef4444" strokeWidth="1.3"/><path d="M4 4l4 4M8 4l-4 4" stroke="#ef4444" strokeWidth="1.3" strokeLinecap="round"/></svg>;
const RunIc    = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ animation: 'spin .8s linear infinite' }}><circle cx="6" cy="6" r="4.5" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="16 10"/></svg>;
const StopIc   = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5" stroke="#f59e0b" strokeWidth="1.3"/><rect x="3.5" y="3.5" width="5" height="5" rx="1" fill="#f59e0b"/></svg>;

function dur(log) {
  if (!log.finishedAt) return '—';
  const ms = new Date(log.finishedAt) - new Date(log.startedAt);
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

export default function Logs({ logs, onClear, onDeleteSelected }) {
  const [filter,   setFilter]   = useState('all');
  const [search,   setSearch]   = useState('');
  const [selected, setSelected] = useState(new Set());
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmSel,   setConfirmSel]   = useState(false);
  const api = window.electronAPI;

  const visible = logs.filter(l => {
    if (filter !== 'all' && l.status !== filter) return false;
    if (search && !l.jobName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const allVisibleSelected = visible.length > 0 && visible.every(l => selected.has(l.id));

  const toggleAll = () => {
    if (allVisibleSelected) {
      setSelected(prev => { const s = new Set(prev); visible.forEach(l => s.delete(l.id)); return s; });
    } else {
      setSelected(prev => { const s = new Set(prev); visible.forEach(l => s.add(l.id)); return s; });
    }
  };

  const toggleOne = id => {
    setSelected(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };

  const handleDeleteSelected = async () => {
    await onDeleteSelected([...selected]);
    setSelected(new Set());
    setConfirmSel(false);
  };

  const statusIcon = s => {
    if (s === 'success') return <OkIc />;
    if (s === 'error')   return <ErrIc />;
    if (s === 'stopped') return <StopIc />;
    return <RunIc />;
  };

  const statusBadge = s => {
    if (s === 'success') return <span className="badge b-green">OK</span>;
    if (s === 'error')   return <span className="badge b-red">Errore</span>;
    if (s === 'stopped') return <span className="badge b-amber">Interrotto</span>;
    return <span className="badge b-blue">In corso</span>;
  };

  return (
    <div className="page">
      <div className="ph">
        <div className="ph-left">
          <div className="ph-title">Log dei backup</div>
          <div className="ph-sub">{logs.length} operazioni · {selected.size > 0 ? `${selected.size} selezionat${selected.size===1?'o':'i'}` : 'nessuna selezione'}</div>
        </div>
        <div className="ph-right">
          {/* Delete selected */}
          {selected.size > 0 && (
            confirmSel ? (
              <>
                <span style={{ fontSize: 12, color: 'var(--tx2)' }}>Eliminare {selected.size} log?</span>
                <button className="btn btn-danger btn-sm" onClick={handleDeleteSelected}>Sì</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setConfirmSel(false)}>No</button>
              </>
            ) : (
              <button className="btn btn-danger btn-sm" onClick={() => setConfirmSel(true)}>
                {trashIc} Elimina selezionati ({selected.size})
              </button>
            )
          )}
          {/* Clear all */}
          {confirmClear ? (
            <>
              <span style={{ fontSize: 12, color: 'var(--tx2)' }}>Svuotare tutto?</span>
              <button className="btn btn-danger btn-sm" onClick={() => { onClear(); setSelected(new Set()); setConfirmClear(false); }}>Sì</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirmClear(false)}>No</button>
            </>
          ) : (
            <button className="btn btn-ghost btn-sm" onClick={() => setConfirmClear(true)}>{trashIc} Svuota tutto</button>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
        <input className="inp" style={{ maxWidth: 200, fontSize: 12 }}
          placeholder="Cerca job..." value={search} onChange={e => setSearch(e.target.value)} />
        <div style={{ display: 'flex', gap: 4 }}>
          {[['all','Tutti'],['success','Riusciti'],['error','Errori'],['stopped','Interrotti'],['running','In corso']].map(([v,l]) => (
            <button key={v} className={`btn btn-sm ${filter===v?'btn-primary':'btn-ghost'}`} onClick={() => setFilter(v)}>{l}</button>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {visible.length === 0 ? (
          <div className="empty">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><rect x="2" y="4" width="24" height="20" rx="2" stroke="currentColor" strokeWidth="1.4"/><path d="M2 10h24M7 16h14M7 20h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
            <span className="empty-title">{search || filter !== 'all' ? 'Nessun risultato' : 'Nessun log'}</span>
            <span className="empty-sub">{!search && filter === 'all' ? 'Esegui un backup per vedere i log qui' : 'Cambia i filtri'}</span>
          </div>
        ) : (
          <div className="log-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 32, textAlign: 'center' }}>
                    <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll}
                      style={{ accentColor: 'var(--blue)', cursor: 'pointer', width: 13, height: 13 }} />
                  </th>
                  <th style={{ width: 18 }} />
                  <th>Job</th>
                  <th>Stato</th>
                  <th>Data</th>
                  <th>Durata</th>
                  <th>Dim.</th>
                  <th>Output</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(log => (
                  <tr key={log.id} style={{ background: selected.has(log.id) ? 'rgba(59,130,246,.06)' : undefined }}>
                    <td style={{ textAlign: 'center' }}>
                      <input type="checkbox" checked={selected.has(log.id)} onChange={() => toggleOne(log.id)}
                        style={{ accentColor: 'var(--blue)', cursor: 'pointer', width: 13, height: 13 }} />
                    </td>
                    <td style={{ paddingRight: 0 }}>{statusIcon(log.status)}</td>
                    <td><span className="td-name" style={{ maxWidth: 160, display: 'block' }}>{log.jobName}</span></td>
                    <td>{statusBadge(log.status)}</td>
                    <td><span className="td-mono">{new Date(log.startedAt).toLocaleString('it-IT')}</span></td>
                    <td><span className="td-mono">{dur(log)}</span></td>
                    <td><span className="td-mono">{log.sizeMb > 0 ? `${log.sizeMb} MB` : '—'}</span></td>
                    <td>
                      {log.status === 'success' && log.outputFile
                        ? <button className="btn btn-ghost btn-sm" onClick={() => api?.showFile(log.outputFile)} title={log.outputFile}>{folderIc} Apri</button>
                        : log.error
                          ? <span style={{ fontSize: 10, color: 'var(--red)', fontFamily: 'Consolas,monospace', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }} title={log.error}>{log.error}</span>
                          : '—'
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
