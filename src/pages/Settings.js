import React, { useState, useEffect } from 'react';

function Tog({ checked, onChange }) {
  return (
    <label className="tog">
      <input type="checkbox" checked={!!checked} onChange={e => onChange(e.target.checked)} />
      <span className="tog-track" />
    </label>
  );
}

function Row({ label, desc, children }) {
  return (
    <div className="set-row">
      <div className="set-row-left">
        <div className="set-row-label">{label}</div>
        {desc && <div className="set-row-desc">{desc}</div>}
      </div>
      {children}
    </div>
  );
}

export default function Settings({ settings, onSave }) {
  const [f, setF] = useState(settings);
  useEffect(() => setF(settings), [settings]);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));

  return (
    <div className="page">
      <div className="ph">
        <div className="ph-left">
          <div className="ph-title">Impostazioni</div>
          <div className="ph-sub">Configura il comportamento dell'applicazione</div>
        </div>
        <div className="ph-right">
          <button className="btn btn-primary" onClick={() => onSave(f)}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 10.5V8l2.5-2.5H10V10.5H2zM4.5 2H2v3.5h8V2H7" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg>
            Salva
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'start' }}>

        {/* Notifications */}
        <div className="card">
          <div className="card-hd">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M7 1.5a5 5 0 015 5v2.5l1 2H1l1-2V6.5a5 5 0 015-5zM5.5 12.5a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>
            Notifiche
          </div>
          <Row label="Notifiche Windows" desc="Notifica di sistema al termine di ogni backup">
            <Tog checked={f.notifications} onChange={v => set('notifications', v)} />
          </Row>
          <Row label="Notifica minimizzazione" desc="Avvisa quando l'app si riduce nel tray">
            <Tog checked={f.notifyOnMinimize ?? true} onChange={v => set('notifyOnMinimize', v)} />
          </Row>
        </div>

        {/* Startup */}
        <div className="card">
          <div className="card-hd">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.3"/><path d="M4 7l2 2 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Avvio
          </div>
          <Row label="Avvia con Windows" desc="BackupMaster si avvia automaticamente all'accensione">
            <Tog checked={f.startWithWindows} onChange={v => set('startWithWindows', v)} />
          </Row>
          <Row
            label="Avvia solo nel tray"
            desc={f.startWithWindows
              ? "All'avvio non compare la finestra, solo l'icona nel tray"
              : "Richiede 'Avvia con Windows' attivo"}
          >
            <Tog
              checked={f.startMinimized}
              onChange={v => set('startMinimized', v)}
            />
          </Row>
          {f.startMinimized && !f.startWithWindows && (
            <div className="ibox ibox-blue" style={{ marginTop: 10 }}>
              Attiva prima "Avvia con Windows" per usare questa opzione.
            </div>
          )}
        </div>

        {/* About */}
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-hd">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3"/><path d="M7 6v4M7 4.5v.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
            Informazioni
          </div>
          <div className="info-grid">
            {[
              ['Versione',     '1.0.0'],
              ['Archivio',     'ZIP · TAR.GZ · TAR · 7Z'],
              ['Scheduling',   'node-schedule'],
              ['Compressione', 'archiver + 7-Zip CLI'],
              ['Persistenza',  'electron-store'],
              ['Framework',    'Electron 28 + React 18'],
            ].map(([k, v]) => (
              <div key={k}>
                <div className="info-k">{k}</div>
                <div className="info-v">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
