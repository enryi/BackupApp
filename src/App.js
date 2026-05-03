import React, { useState, useEffect } from 'react';
import TitleBar from './components/TitleBar';
import Sidebar from './components/Sidebar';
import Toast, { toast } from './components/Toast';
import Dashboard from './pages/Dashboard';
import JobEditor from './pages/JobEditor';
import Logs from './pages/Logs';
import Settings from './pages/Settings';
import './App.css';

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [jobs, setJobs] = useState([]);
  const [editingJob, setEditingJob] = useState(null);
  const [logs, setLogs] = useState([]);
  const [runningJobs, setRunningJobs] = useState(new Set());
  const [progress, setProgress] = useState({});
  const [settings, setSettings] = useState({
    notifications: true, notifyOnMinimize: true,
    startWithWindows: false, startMinimized: false
  });
  const api = window.electronAPI;

  useEffect(() => {
    loadAll();
    if (!api) return;

    // Log appears immediately when backup starts (status: running)
    api.onBackupStarted(entry => {
      setLogs(prev => {
        const exists = prev.some(l => l.id === entry.id);
        return exists ? prev : [entry, ...prev].slice(0, 500);
      });
      setRunningJobs(prev => new Set([...prev, entry.jobId]));
    });

    api.onBackupProgress(data => {
      setProgress(prev => ({ ...prev, [data.jobId]: data }));
      if (data.status !== 'running') {
        setTimeout(() => setProgress(prev => {
          const n = { ...prev }; delete n[data.jobId]; return n;
        }), 1500);
      }
    });

    api.onBackupCompleted(log => {
      setRunningJobs(prev => { const s = new Set(prev); s.delete(log.jobId); return s; });
      // Update the existing running entry in-place
      setLogs(prev => {
        const idx = prev.findIndex(l => l.id === log.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = log;
          return next;
        }
        return [log, ...prev].slice(0, 500);
      });
      if (log.status === 'success')
        toast(`✓ ${log.jobName} — ${log.sizeMb} MB`, 'success');
      else if (log.status === 'stopped')
        toast(`⏹ ${log.jobName} interrotto`, 'info');
      else
        toast(`✕ ${log.jobName}: ${log.error || 'errore'}`, 'error');
    });

    api.onBackupSkipped(data => {
      toast(`⏭ ${data.jobName}: ${data.reason}`, 'info');
    });
  }, []);

  const loadAll = async () => {
    if (!api) return;
    const [j, l, s] = await Promise.all([api.getJobs(), api.getLogs(), api.getSettings()]);
    setJobs(j); setLogs(l); setSettings(s);
  };

  const nav = p => { if (p !== 'editor') setEditingJob(null); setPage(p); };

  const handleRunJob = job => {
    // runningJobs updated via onBackupStarted
    toast(`Avvio: ${job.name}`, 'info');
    api.runBackup(job);
  };

  const handleStopJob = async job => {
    await api.stopBackup(job.id);
  };

  const handleDeleteLogs = async ids => {
    const updated = await api.deleteLogs(ids);
    setLogs(updated);
    toast(`${ids.length} log eliminat${ids.length === 1 ? 'o' : 'i'}`, 'info');
  };

  return (
    <div className="app">
      <TitleBar />
      <div className="app-body">
        <Sidebar page={page} onNavigate={nav} jobCount={jobs.length} />
        <div className="page-wrap">
          {page === 'dashboard' &&
            <Dashboard
              jobs={jobs} logs={logs} runningJobs={runningJobs} progress={progress}
              onNewJob={() => { setEditingJob(null); setPage('editor'); }}
              onEditJob={j => { setEditingJob(j); setPage('editor'); }}
              onDeleteJob={async id => { setJobs(await api.deleteJob(id)); toast('Job eliminato', 'info'); }}
              onRunJob={handleRunJob}
              onStopJob={handleStopJob}
            />}
          {page === 'editor' &&
            <JobEditor
              job={editingJob}
              onCancel={() => { setEditingJob(null); setPage('dashboard'); }}
              onSave={async job => {
                setJobs(await api.saveJob(job));
                setPage('dashboard'); setEditingJob(null);
                toast(`"${job.name}" salvato`, 'success');
              }}
            />}
          {page === 'logs' &&
            <Logs
              logs={logs}
              onClear={async () => { await api.clearLogs(); setLogs([]); toast('Log svuotati', 'info'); }}
              onDeleteSelected={handleDeleteLogs}
            />}
          {page === 'settings' &&
            <Settings
              settings={settings}
              onSave={async s => { setSettings(await api.saveSettings(s)); toast('Salvato', 'success'); }}
            />}
        </div>
      </div>
      <Toast />
    </div>
  );
}
