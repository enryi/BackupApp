import React, { useState } from 'react';

const Ic = {
  plus:  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>,
  arch:  <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><rect x="1" y="2" width="12" height="3.5" rx="1" stroke="currentColor" strokeWidth="1.3"/><path d="M2 5.5v6a1 1 0 001 1h8a1 1 0 001-1v-6" stroke="currentColor" strokeWidth="1.3"/><path d="M5 8.5h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  cal:   <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><rect x="1" y="2" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><path d="M1 6h12M4.5 1v2M9.5 1v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  ok:    <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.3"/><path d="M4.5 7l2 2 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  err:   <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.3"/><path d="M5 5l4 4M9 5l-4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  play:  <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M2.5 2l7 3.5-7 3.5V2z" fill="currentColor"/></svg>,
  stop:  <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><rect x="1.5" y="1.5" width="7" height="7" rx="1.5" fill="currentColor"/></svg>,
  edit:  <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M7.5 1.5l2 2L3 10H1V8L7.5 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg>,
  trash: <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M2 3h7M4.5 3V2h2v1M4 3v5.5M7 3v5.5M3 3l.5 6.5h4L8 3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  clk:   <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="1.2"/><path d="M5 3v2.2l1.5 1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>,
  ref:   <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M1 4.5a3.5 3.5 0 103.5-3.5H3M3 1L1 3l2 2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  shld:  <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M4.5 1L1 2.5V5c0 2 1.5 3 3.5 3.5C7 8 8.5 7 8.5 5V2.5L4.5 1z" stroke="currentColor" strokeWidth="1.1"/></svg>,
  fold:  <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M1 3.5A1 1 0 012 2.5h2.5L5 4h4.5a1 1 0 011 1V8.5a1 1 0 01-1 1H2a1 1 0 01-1-1V3.5z" stroke="currentColor" strokeWidth="1.1"/></svg>,
};

const sched = s => {
  if (!s?.enabled) return null;
  const d = ['Dom','Lun','Mar','Mer','Gio','Ven','Sab'];
  if (s.type === 'startup')          return 'Avvio';
  if (s.type === 'daily-on-startup') return 'Giorn./avvio';
  if (s.type === 'daily')            return `Giorn. ${s.time || ''}`;
  if (s.type === 'weekly')           return `${d[s.dayOfWeek ?? 1]} ${s.time || ''}`;
  if (s.type === 'monthly')          return `Giorno ${s.dayOfMonth}`;
  if (s.type === 'interval')         return `/${s.intervalValue}${s.intervalUnit[0]}`;
  return null;
};

function Stat({ label, val, icon, color }) {
  return (
    <div className="stat">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <div className="stat-icon" style={{ background: `${color}18`, color }}>{icon}</div>
      </div>
      <div className="stat-val" style={{ color }}>{val}</div>
    </div>
  );
}

function SBadge({ s }) {
  if (s === 'success') return <span className="badge b-green">OK</span>;
  if (s === 'error')   return <span className="badge b-red">Errore</span>;
  if (s === 'stopped') return <span className="badge b-amber">Interrotto</span>;
  return <span className="badge b-blue">In corso</span>;
}

export default function Dashboard({ jobs, logs, runningJobs, progress, onNewJob, onEditJob, onDeleteJob, onRunJob, onStopJob }) {
  const [del, setDel] = useState(null);
  const [stopping, setStopping] = useState(new Set()); // IDs of jobs being stopped
  const recent = logs.slice(0, 6);

  const handleStop = async job => {
    setStopping(prev => new Set([...prev, job.id]));
    await onStopJob(job);
    // Will auto-clear when onBackupCompleted fires and removes from runningJobs
    setTimeout(() => setStopping(prev => { const s = new Set(prev); s.delete(job.id); return s; }), 3000);
  };

  return (
    <div className="page">
      {/* Header */}
      <div className="ph">
        <div className="ph-left">
          <div className="ph-title">Dashboard</div>
          <div className="ph-sub">Monitora e gestisci i backup</div>
        </div>
        <div className="ph-right">
          <button className="btn btn-primary" onClick={onNewJob}>{Ic.plus} Nuovo Job</button>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        <Stat label="Job configurati" val={jobs.length}                                    icon={Ic.arch} color="#3b82f6" />
        <Stat label="Pianificati"     val={jobs.filter(j => j.schedule?.enabled).length}   icon={Ic.cal}  color="#8b5cf6" />
        <Stat label="Riusciti"        val={logs.filter(l => l.status === 'success').length} icon={Ic.ok}   color="#22c55e" />
        <Stat label="Errori"          val={logs.filter(l => l.status === 'error').length}   icon={Ic.err}  color="#ef4444" />
      </div>

      {/* Body */}
      <div className="two-col">

        {/* Jobs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--tx2)', textTransform: 'uppercase', letterSpacing: '.7px', marginBottom: 2 }}>
            Job di backup
          </div>

          {jobs.length === 0 ? (
            <div className="card" style={{ padding: '32px 20px' }}>
              <div className="empty">
                {Ic.arch}
                <span className="empty-title">Nessun job configurato</span>
                <span className="empty-sub">Clicca "Nuovo Job" per iniziare</span>
              </div>
            </div>
          ) : jobs.map(job => {
            const running   = runningJobs.has(job.id);
            const isStopping = stopping.has(job.id);
            const prog      = progress[job.id];
            const sc        = sched(job.schedule);

            return (
              <div key={job.id} className={`jcard${running ? ' jcard-running' : ''}`}>
                {/* Top row */}
                <div className="jcard-top">
                  <span className="jcard-name">{job.name}</span>
                  <div className="jcard-acts">
                    {del === job.id ? (
                      /* Confirm delete */
                      <div className="confirm">
                        <span>Eliminare?</span>
                        <button className="btn btn-danger btn-sm" onClick={() => { onDeleteJob(job.id); setDel(null); }}>Sì</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setDel(null)}>No</button>
                      </div>
                    ) : running ? (
                      /* Running state: only show Stop */
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleStop(job)}
                        disabled={isStopping}
                        style={{ gap: 5 }}
                      >
                        {isStopping
                          ? <><span className="spin" /> Arresto...</>
                          : <>{Ic.stop} Stop</>}
                      </button>
                    ) : (
                      /* Idle state */
                      <>
                        <button className="btn btn-ok btn-sm" onClick={() => onRunJob(job)}>{Ic.play} Avvia</button>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => onEditJob(job)} title="Modifica">{Ic.edit}</button>
                        <button className="btn btn-danger btn-sm btn-icon" onClick={() => setDel(job.id)} title="Elimina">{Ic.trash}</button>
                      </>
                    )}
                  </div>
                </div>

                {/* Tags */}
                <div className="jcard-tags">
                  <span className="badge b-blue">{job.format?.toUpperCase()}</span>
                  <span className="badge b-pur">{job.compression}</span>
                  {job.incremental        && <span className="badge b-amber">{Ic.ref} Incr.</span>}
                  {job.retention?.enabled && <span className="badge b-red">{Ic.shld} Ret.</span>}
                  {sc                     && <span className="badge b-dim">{Ic.clk} {sc}</span>}
                </div>

                {/* Path */}
                {job.destination &&
                  <div className="jcard-path" title={job.destination}>{Ic.fold}&nbsp;{job.destination}</div>}

                {/* Progress (only when running) */}
                {running && prog && (
                  <>
                    <div className="prog-info">
                      <span title={prog.file}>{prog.file || '...'}</span>
                      <span>{prog.filesProcessed ?? 0}/{prog.total ?? '?'} · {prog.percent ?? 0}%</span>
                    </div>
                    <div className="prog-bar">
                      <div className="prog-fill" style={{ width: `${prog.percent ?? 0}%` }} />
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Recent log */}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--tx2)', textTransform: 'uppercase', letterSpacing: '.7px', marginBottom: 10 }}>
            Ultimi backup
          </div>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {recent.length === 0 ? (
              <div className="empty" style={{ padding: '28px 16px' }}>
                <span className="empty-title">Nessun backup eseguito</span>
              </div>
            ) : recent.map((log, i) => (
              <div key={log.id} style={{ padding: '9px 13px', borderBottom: i < recent.length - 1 ? '1px solid var(--line)' : 'none', minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 3, minWidth: 0 }}>
                  <span style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{log.jobName}</span>
                  <SBadge s={log.status} />
                </div>
                <div style={{ fontSize: 10, fontFamily: 'Consolas,monospace', color: 'var(--tx2)', display: 'flex', gap: 8, overflow: 'hidden' }}>
                  <span style={{ whiteSpace: 'nowrap' }}>{new Date(log.startedAt).toLocaleString('it-IT')}</span>
                  {log.sizeMb > 0 && <span style={{ color: 'var(--tx3)', whiteSpace: 'nowrap' }}>{log.sizeMb} MB</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
