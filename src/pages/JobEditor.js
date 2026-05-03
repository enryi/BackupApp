import React, { useState } from 'react';

const Ic = {
  back:  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M8 2L4 6 8 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  save:  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 10.5V8l2.5-2.5H10V10.5H2zM4.5 2H2v3.5h8V2H7" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg>,
  fold:  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M1 3.5A1 1 0 012 2.5h2.5L5 4h4.5a1 1 0 011 1V9a1 1 0 01-1 1H2a1 1 0 01-1-1V3.5z" stroke="currentColor" strokeWidth="1.2"/></svg>,
  file:  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 1.5h4l3 3V10a1 1 0 01-1 1H3a1 1 0 01-1-1V2.5a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.2"/><path d="M7 1.5V5h3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg>,
  trash: <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M2 3h7M4.5 3V2h2v1M4 3v5.5M7 3v5.5M3 3l.5 6.5h4L8 3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  ref:   <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M1.5 5.5a4 4 0 104-4H4M4 1.5L1.5 4 4 6.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>,
};

const FMTS = [
  { id: 'zip',    name: 'ZIP',    desc: 'Compatibile con tutto: WinRAR, 7-Zip, Esplora risorse' },
  { id: '7z',     name: '7Z',     desc: 'Massima compressione — richiede 7-Zip installato sul PC' },
  { id: 'tar.gz', name: 'TAR.GZ', desc: 'Compressione ottimale — comune su Linux/Mac' },
  { id: 'tar',    name: 'TAR',    desc: 'Archivio senza compressione — velocissimo' },
];

const COMPS = [
  { id: 'none',   name: 'Nessuna', desc: 'Nessuna compressione, più veloce' },
  { id: 'fast',   name: 'Veloce',  desc: 'Leggera, buona velocità' },
  { id: 'normal', name: 'Normale', desc: 'Bilanciata — consigliata' },
  { id: 'max',    name: 'Massima', desc: 'File più piccoli, più lento' },
];

const SCHEDS = [
  { id: '',                 label: 'Manuale',                 desc: 'Esegui solo su richiesta' },
  { id: 'startup',          label: 'Ad ogni avvio',           desc: 'Parte ogni volta che apri BackupMaster' },
  { id: 'daily-on-startup', label: "Giornaliera (all'avvio)", desc: "Parte all'avvio solo se oggi non è ancora stato fatto" },
  { id: 'interval',         label: 'A intervallo',            desc: '' },
  { id: 'daily',            label: 'Ogni giorno',             desc: 'A orario fisso ogni giorno' },
  { id: 'weekly',           label: 'Ogni settimana',          desc: '' },
  { id: 'monthly',          label: 'Ogni mese',               desc: '' },
];
const DAYS = ['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato'];

function base() {
  return {
    id: Date.now().toString(), name: '', sources: [], destination: '',
    format: 'zip', compression: 'normal', incremental: false,
    retention: { enabled: false, keepCount: 5, keepDays: 30 },
    schedule: { enabled: false, type: '', time: '02:00', dayOfWeek: 1, dayOfMonth: 1, intervalValue: 1, intervalUnit: 'hours' }
  };
}

function Tog({ checked, onChange }) {
  return (
    <label className="tog">
      <input type="checkbox" checked={!!checked} onChange={e => onChange(e.target.checked)} />
      <span className="tog-track" />
    </label>
  );
}

export default function JobEditor({ job, onSave, onCancel }) {
  const [f, setF] = useState(() => {
    const b = base();
    if (!job) return b;
    return { ...b, ...job, schedule: { ...b.schedule, ...job.schedule }, retention: { ...b.retention, ...job.retention } };
  });
  const [err, setErr] = useState({});
  const api = window.electronAPI;

  const set  = (k, v) => setF(p => ({ ...p, [k]: v }));
  const setS = (k, v) => setF(p => ({ ...p, schedule: { ...p.schedule, [k]: v } }));
  const setR = (k, v) => setF(p => ({ ...p, retention: { ...p.retention, [k]: v } }));

  const addSrc = async mode => {
    const ps = await api?.selectPaths(mode);
    if (ps?.length) set('sources', [...f.sources, ...ps.filter(p => !f.sources.includes(p))]);
  };
  const pickDest = async () => { const d = await api?.selectDestination(); if (d) set('destination', d); };

  const validate = () => {
    const e = {};
    if (!f.name.trim())    e.name = 'Campo obbligatorio';
    if (!f.sources.length) e.sources = 'Aggiungi almeno una sorgente';
    if (!f.destination)    e.destination = 'Seleziona destinazione';
    setErr(e); return !Object.keys(e).length;
  };

  const save = () => {
    if (!validate()) return;
    onSave({ ...f, schedule: { ...f.schedule, enabled: !!f.schedule.type } });
  };

  const showTime = ['daily','weekly','monthly'].includes(f.schedule.type) ||
    (f.schedule.type === 'interval' && f.schedule.intervalUnit === 'days');

  const schedInfo = {
    'startup':          'Il backup parte automaticamente ogni volta che apri BackupMaster.',
    'daily-on-startup': "All'avvio l'app controlla se oggi è già stato eseguito un backup. Se no, lo avvia.",
  }[f.schedule.type];

  // 7z doesn't use archiver compression levels — note it
  const is7z = f.format === '7z';

  return (
    <div className="page">
      <div className="ph">
        <div className="ph-left">
          <div className="ph-title">{job ? 'Modifica Job' : 'Nuovo Job'}</div>
          <div className="ph-sub">Sorgenti · Formato · Pianificazione · Retention</div>
        </div>
        <div className="ph-right">
          <button className="btn btn-ghost" onClick={onCancel}>{Ic.back} Annulla</button>
          <button className="btn btn-primary" onClick={save}>{Ic.save} Salva Job</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'start', minWidth: 0 }}>

        {/* ── LEFT ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>

          <div className="card">
            <div className="card-hd">Informazioni</div>
            <div className="field">
              <label className="flabel">Nome del Job</label>
              <input className="inp" placeholder="es. Backup Documenti" value={f.name}
                onChange={e => set('name', e.target.value)} />
              {err.name && <span className="ferr">{err.name}</span>}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, minWidth: 0 }}>
              <span className="card-hd" style={{ marginBottom: 0 }}>Sorgenti</span>
              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => addSrc('folder')}>{Ic.fold} Cartella</button>
                <button className="btn btn-ghost btn-sm" onClick={() => addSrc('file')}>{Ic.file} File</button>
              </div>
            </div>
            {err.sources && <span className="ferr" style={{ display: 'block', marginBottom: 8 }}>{err.sources}</span>}
            {f.sources.length === 0
              ? <div style={{ fontSize: 11, color: 'var(--tx3)', textAlign: 'center', padding: '12px 0' }}>Nessuna sorgente aggiunta</div>
              : <div className="src-list">
                  {f.sources.map((s, i) => (
                    <div key={i} className="src-item">
                      <span className="src-path" title={s}>{s}</span>
                      <button className="btn btn-danger btn-sm btn-icon"
                        onClick={() => set('sources', f.sources.filter((_, j) => j !== i))}>{Ic.trash}</button>
                    </div>
                  ))}
                </div>
            }
          </div>

          <div className="card">
            <div className="card-hd">Destinazione</div>
            <div style={{ display: 'flex', gap: 6, minWidth: 0 }}>
              <input className="inp inp-mono" readOnly placeholder="Seleziona cartella..."
                value={f.destination} onClick={pickDest} style={{ cursor: 'pointer', flex: 1, minWidth: 0 }} />
              <button className="btn btn-ghost btn-icon" onClick={pickDest}>{Ic.fold}</button>
            </div>
            {err.destination && <span className="ferr" style={{ display: 'block', marginTop: 4 }}>{err.destination}</span>}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minWidth: 0 }}>
              <div>
                <div className="card-hd" style={{ marginBottom: 2 }}>Backup incrementale</div>
                <div style={{ fontSize: 11, color: 'var(--tx2)', marginTop: -8 }}>Solo file modificati dall'ultimo backup</div>
              </div>
              <Tog checked={f.incremental} onChange={v => set('incremental', v)} />
            </div>
            {f.incremental && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
                <div className="ibox ibox-blue" style={{ marginBottom: 8 }}>
                  I checksum vengono salvati localmente e confrontati ad ogni backup.
                </div>
                {job && (
                  <button className="btn btn-ghost btn-sm"
                    onClick={async () => { await api?.resetIncremental(f.id); }}>
                    {Ic.ref} Reset checksum (forza backup completo)
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>

          <div className="card">
            <div className="card-hd">Formato archivio</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {FMTS.map(fmt => (
                <label key={fmt.id} className={`opt${f.format === fmt.id ? ' on' : ''}`}>
                  <input type="radio" name="fmt" checked={f.format === fmt.id} onChange={() => set('format', fmt.id)} />
                  <div className="opt-dot" />
                  <div style={{ minWidth: 0 }}>
                    <div className="opt-name">{fmt.name}</div>
                    <div className="opt-desc">{fmt.desc}</div>
                  </div>
                </label>
              ))}
            </div>
            {is7z && (
              <div className="ibox ibox-blue" style={{ marginTop: 10 }}>
                Il formato 7Z richiede che <strong>7-Zip</strong> sia installato sul PC (<code style={{fontSize:10}}>7-zip.org</code>).
                Il livello di compressione è controllato dal campo qui sotto.
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-hd">Compressione</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {COMPS.map(c => (
                <label key={c.id} className={`opt${f.compression === c.id ? ' on' : ''}`}>
                  <input type="radio" name="comp" checked={f.compression === c.id} onChange={() => set('compression', c.id)} />
                  <div style={{ minWidth: 0 }}>
                    <div className="opt-name">{c.name}</div>
                    <div className="opt-desc">{c.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minWidth: 0, marginBottom: f.retention.enabled ? 12 : 0 }}>
              <div>
                <div className="card-hd" style={{ marginBottom: 2 }}>Retention policy</div>
                <div style={{ fontSize: 11, color: 'var(--tx2)', marginTop: -8 }}>Elimina automaticamente i backup vecchi</div>
              </div>
              <Tog checked={f.retention.enabled} onChange={v => setR('enabled', v)} />
            </div>
            {f.retention.enabled && (
              <div style={{ paddingTop: 12, borderTop: '1px solid var(--line)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label className="flabel">Ultimi N backup</label>
                  <input type="number" className="inp" min={0} max={999} value={f.retention.keepCount}
                    onChange={e => setR('keepCount', parseInt(e.target.value) || 0)} />
                  <span style={{ fontSize: 10, color: 'var(--tx3)' }}>0 = illimitato</span>
                </div>
                <div className="field">
                  <label className="flabel">Elimina dopo (giorni)</label>
                  <input type="number" className="inp" min={0} max={9999} value={f.retention.keepDays}
                    onChange={e => setR('keepDays', parseInt(e.target.value) || 0)} />
                  <span style={{ fontSize: 10, color: 'var(--tx3)' }}>0 = disabilitato</span>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-hd">Pianificazione</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: f.schedule.type ? 12 : 0 }}>
              {SCHEDS.map(s => (
                <label key={s.id} className={`opt${f.schedule.type === s.id ? ' on' : ''}`} style={{ alignItems: 'center' }}>
                  <input type="radio" name="sched" checked={f.schedule.type === s.id} onChange={() => setS('type', s.id)} />
                  <div className="opt-dot" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div className="opt-name">{s.label}</div>
                    {s.desc && <div className="opt-desc">{s.desc}</div>}
                  </div>
                </label>
              ))}
            </div>

            {schedInfo && <div className="ibox ibox-blue" style={{ marginTop: 4 }}>{schedInfo}</div>}

            {f.schedule.type === 'interval' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
                <div className="field">
                  <label className="flabel">Ogni</label>
                  <input type="number" className="inp" min={1} value={f.schedule.intervalValue}
                    onChange={e => setS('intervalValue', e.target.value)} />
                </div>
                <div className="field">
                  <label className="flabel">Unità</label>
                  <select className="sel" value={f.schedule.intervalUnit} onChange={e => setS('intervalUnit', e.target.value)}>
                    <option value="minutes">Minuti</option>
                    <option value="hours">Ore</option>
                    <option value="days">Giorni</option>
                  </select>
                </div>
              </div>
            )}
            {showTime && (
              <div className="field" style={{ marginTop: 10 }}>
                <label className="flabel">Orario</label>
                <input type="time" className="inp" value={f.schedule.time} onChange={e => setS('time', e.target.value)} />
              </div>
            )}
            {f.schedule.type === 'weekly' && (
              <div className="field" style={{ marginTop: 10 }}>
                <label className="flabel">Giorno</label>
                <select className="sel" value={f.schedule.dayOfWeek} onChange={e => setS('dayOfWeek', parseInt(e.target.value))}>
                  {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                </select>
              </div>
            )}
            {f.schedule.type === 'monthly' && (
              <div className="field" style={{ marginTop: 10 }}>
                <label className="flabel">Giorno del mese (1–28)</label>
                <input type="number" className="inp" min={1} max={28} value={f.schedule.dayOfMonth}
                  onChange={e => setS('dayOfMonth', parseInt(e.target.value))} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
