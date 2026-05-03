const {
  app, BrowserWindow, ipcMain, dialog, shell,
  Tray, Menu, Notification, nativeImage
} = require('electron');
const path  = require('path');
const fs    = require('fs');
const { spawn } = require('child_process');
const archiver  = require('archiver');
const schedule  = require('node-schedule');
const Store     = require('electron-store');

const store = new Store();
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
const ICON  = path.join(__dirname, '../public/icon.ico');

// Tray icon embedded as base64 - works inside ASAR, no file path needed
const TRAY_PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAfElEQVR4nGNkgALrpm//GUgAR+u4GBkYGBgYYZqv9CuSop9Bp/A+w9E6LkZGcjQjG8JElk4kwIJsGikA5mqKXUA9L1zpV2TgFZAmStPnD09p4AIYkE88chKX4ofzbcwJGoBNEaku6MViaDHRBuBTjA1QHIiUZyaYALnZGQDJoS+AxnIr9wAAAABJRU5ErkJggg==';

let mainWindow = null;
let tray       = null;
const scheduledJobs = {};
const activeBackups = {};

app.whenReady().then(() => {
  createTray();
  createWindow();
  handleStartup();
  // Wait for window ready before running scheduled backups
  mainWindow.once('ready-to-show', () => {
    setTimeout(() => restoreScheduledJobs(), 1500);
  });
});

app.on('window-all-closed', () => {});
app.on('before-quit', () => { app.isQuitting = true; });

function handleStartup() {
  if (isDev) return;
  const s = store.get('settings', {});
  app.setLoginItemSettings({
    openAtLogin:  !!s.startWithWindows,
    openAsHidden: !!s.startMinimized,
    name: 'BackupMaster',
  });
}

function createWindow() {
  const s = store.get('settings', {});
  const startHidden = process.argv.includes('--hidden') || !!s.startMinimized;

  mainWindow = new BrowserWindow({
    width: 1150, height: 800, minWidth: 920, minHeight: 660,
    frame: false, backgroundColor: '#09090c', show: false, icon: ICON,
    webPreferences: { nodeIntegration: false, contextIsolation: true, preload: path.join(__dirname, 'preload.js') }
  });

  mainWindow.once('ready-to-show', () => { if (!startHidden) mainWindow.show(); });

  mainWindow.on('close', e => {
    if (!app.isQuitting) {
      e.preventDefault();
      mainWindow.hide();
      const s = store.get('settings', { notifyOnMinimize: true });
      if (s.notifyOnMinimize !== false)
        sendNotification('BackupMaster', 'In esecuzione nel tray. Doppio click per riaprire.');
    }
  });

  if (isDev) mainWindow.loadURL('http://localhost:3000');
  else       mainWindow.loadFile(path.join(__dirname, '../build/index.html'));
}

function makeTrayIcon() {
  // createFromBuffer with PNG works reliably in Electron on Windows (ASAR included)
  // ICO format does NOT work with createFromBuffer - must use PNG
  try {
    const buf = Buffer.from(TRAY_PNG_B64, 'base64');
    return nativeImage.createFromBuffer(buf, { scaleFactor: 1.0 });
  } catch (e) {
    // Last resort: empty icon (tray still works, just no icon)
    return nativeImage.createEmpty();
  }
}

function buildTrayMenu() {
  const jobs = store.get('backupJobs', []);
  const runItems = jobs.length > 0
    ? jobs.map(j => ({
        label: activeBackups[j.id] ? `⏹  ${j.name} (interrompi)` : `▶  ${j.name}`,
        click: () => activeBackups[j.id] ? stopBackup(j.id) : runBackup(j)
      }))
    : [{ label: 'Nessun job configurato', enabled: false }];

  return Menu.buildFromTemplate([
    { label: 'BackupMaster v1.0', enabled: false },
    { type: 'separator' },
    { label: 'Apri finestra', click: showWindow },
    { type: 'separator' },
    { label: 'Esegui backup', submenu: runItems },
    { type: 'separator' },
    { label: 'Esci', click: () => { app.isQuitting = true; app.quit(); } }
  ]);
}

function createTray() {
  tray = new Tray(makeTrayIcon());
  tray.setToolTip('BackupMaster');
  tray.setContextMenu(buildTrayMenu());
  tray.on('double-click', showWindow);
}

function refreshTray() { tray?.setContextMenu(buildTrayMenu()); }
function showWindow() {
  if (!mainWindow) return;
  mainWindow.show(); mainWindow.focus();
  if (mainWindow.isMinimized()) mainWindow.restore();
}

ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => mainWindow?.isMaximized() ? mainWindow.unmaximize() : mainWindow?.maximize());
ipcMain.on('window-close', () => mainWindow?.close());

ipcMain.handle('dialog:selectPaths', async (_, mode) => {
  const r = await dialog.showOpenDialog(mainWindow, {
    properties: mode === 'folder' ? ['openDirectory', 'multiSelections'] : ['openFile', 'multiSelections'],
    title: mode === 'folder' ? 'Seleziona cartelle' : 'Seleziona file'
  });
  return r.canceled ? [] : r.filePaths;
});

ipcMain.handle('dialog:selectDestination', async () => {
  const r = await dialog.showOpenDialog(mainWindow, { properties: ['openDirectory'], title: 'Seleziona destinazione' });
  return r.canceled ? null : r.filePaths[0];
});

ipcMain.handle('store:getJobs', () => store.get('backupJobs', []));
ipcMain.handle('store:saveJob', (_, job) => {
  const jobs = store.get('backupJobs', []);
  const idx  = jobs.findIndex(j => j.id === job.id);
  if (idx >= 0) jobs[idx] = job; else jobs.push(job);
  store.set('backupJobs', jobs);
  applySchedule(job); refreshTray();
  return jobs;
});
ipcMain.handle('store:deleteJob', (_, id) => {
  const jobs = store.get('backupJobs', []).filter(j => j.id !== id);
  store.set('backupJobs', jobs);
  if (scheduledJobs[id]) { scheduledJobs[id].cancel(); delete scheduledJobs[id]; }
  store.delete(`checksums:${id}`);
  store.delete(`lastBackupDate:${id}`);
  refreshTray(); return jobs;
});

ipcMain.handle('store:getLogs',    ()       => store.get('backupLogs', []));
ipcMain.handle('store:clearLogs',  ()       => { store.set('backupLogs', []); return []; });
ipcMain.handle('store:deleteLogs', (_, ids) => {
  const logs = store.get('backupLogs', []).filter(l => !ids.includes(l.id));
  store.set('backupLogs', logs); return logs;
});
ipcMain.handle('store:getSettings', () =>
  store.get('settings', { notifications: true, notifyOnMinimize: true, startWithWindows: false, startMinimized: false }));
ipcMain.handle('store:saveSettings', (_, s) => { store.set('settings', s); handleStartup(); return s; });
ipcMain.handle('backup:resetIncremental', (_, jobId) => { store.delete(`checksums:${jobId}`); return true; });
ipcMain.on('shell:showFile', (_, p) => shell.showItemInFolder(p));

ipcMain.handle('backup:run',  (_, job)   => runBackup(job));
ipcMain.handle('backup:stop', (_, jobId) => stopBackup(jobId));

function stopBackup(jobId) {
  const a = activeBackups[jobId];
  if (!a) return false;
  a.ctrl.abort(); a.proc?.kill('SIGTERM'); return true;
}

async function runBackup(job) {
  if (activeBackups[job.id]) return null;
  const ctrl = new AbortController();
  activeBackups[job.id] = { ctrl, proc: null };
  refreshTray();

  const ext     = { zip:'zip','tar.gz':'tar.gz',tar:'tar','7z':'7z' }[job.format] ?? 'zip';
  const ts      = new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
  const outName = `${job.name.replace(/\s+/g,'_')}_${ts}.${ext}`;
  const outPath = path.join(job.destination, outName);

  const logEntry = {
    id: Date.now().toString(), jobName: job.name, jobId: job.id,
    startedAt: new Date().toISOString(), status: 'running', outputFile: outPath,
    sizeMb: 0, filesProcessed: 0, skippedFiles: 0, incremental: job.incremental ?? false
  };

  // Persist + send to UI immediately so log appears as "running"
  const logsNow = store.get('backupLogs', []);
  logsNow.unshift(logEntry);
  store.set('backupLogs', logsNow.slice(0,500));
  emit('backup:started', logEntry);
  emit('backup:progress', { jobId: job.id, percent: 0, status: 'running', file: 'Raccolta file...' });

  try {
    await fs.promises.mkdir(job.destination, { recursive: true });
    const allFiles = [];
    for (const src of job.sources) { try { collectFiles(src, allFiles); } catch {} }
    if (ctrl.signal.aborted) throw new Error('STOPPED');

    let filesToBackup = allFiles;
    if (job.incremental) {
      const checksums = store.get(`checksums:${job.id}`, {});
      filesToBackup = allFiles.filter(f => {
        try { const m = fs.statSync(f).mtimeMs; return !checksums[f] || checksums[f] !== m; }
        catch { return true; }
      });
      logEntry.skippedFiles = allFiles.length - filesToBackup.length;
    }

    const total = Math.max(filesToBackup.length, 1);
    let done = 0;

    if (job.format === '7z') {
      await run7zip(job, outPath, filesToBackup, ctrl, f => {
        done++;
        emit('backup:progress', { jobId: job.id, percent: Math.round((done/total)*100), status:'running', file:f, filesProcessed:done, total });
      });
    } else {
      await new Promise((resolve, reject) => {
        if (ctrl.signal.aborted) { reject(new Error('STOPPED')); return; }
        const output = fs.createWriteStream(outPath);
        let arc;
        if (job.format==='zip') arc = archiver('zip', { zlib:{ level: compressionLevel(job.compression) } });
        else if (job.format==='tar.gz') arc = archiver('tar', { gzip:true, gzipOptions:{ level: compressionLevel(job.compression) } });
        else arc = archiver('tar');

        ctrl.signal.addEventListener('abort', () => { arc.abort(); reject(new Error('STOPPED')); }, { once:true });
        arc.on('entry', entry => {
          done++;
          emit('backup:progress', { jobId:job.id, percent:Math.round((done/total)*100), status:'running', file:entry.name, filesProcessed:done, total });
        });
        output.on('close', resolve);
        arc.on('error', reject);
        arc.pipe(output);

        if (job.incremental && filesToBackup.length > 0) {
          for (const src of job.sources) {
            try {
              const stat = fs.statSync(src);
              if (stat.isDirectory()) filesToBackup.filter(f=>f.startsWith(src)).forEach(f=>arc.file(f,{name:path.relative(path.dirname(src),f)}));
              else if (filesToBackup.includes(src)) arc.file(src,{name:path.basename(src)});
            } catch {}
          }
        } else {
          for (const src of job.sources) {
            try {
              const stat = fs.statSync(src);
              if (stat.isDirectory()) arc.directory(src, path.basename(src));
              else arc.file(src, {name:path.basename(src)});
            } catch {}
          }
        }
        arc.finalize();
      });
    }

    if (job.incremental) {
      const checksums = store.get(`checksums:${job.id}`, {});
      for (const f of filesToBackup) { try { checksums[f] = fs.statSync(f).mtimeMs; } catch {} }
      store.set(`checksums:${job.id}`, checksums);
    }

    const stat = fs.statSync(outPath);
    logEntry.status = 'success';
    logEntry.sizeMb = (stat.size/1024/1024).toFixed(2);
    logEntry.filesProcessed = done;
    if (job.retention?.enabled) applyRetention(job);
    // daily-on-startup: file-existence check handles deduplication — no store write needed
    sendNotification('✅ Backup completato', `${job.name} — ${logEntry.sizeMb} MB`);

  } catch (err) {
    const stopped = err.message === 'STOPPED';
    logEntry.status = stopped ? 'stopped' : 'error';
    logEntry.error  = stopped ? "Interrotto dall'utente" : err.message;
    if (!stopped) sendNotification('❌ Backup fallito', `${job.name}: ${err.message}`);
    try { if (fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch {}
  }

  delete activeBackups[job.id]; refreshTray();
  logEntry.finishedAt = new Date().toISOString();
  const logs = store.get('backupLogs', []);
  const idx  = logs.findIndex(l => l.id === logEntry.id);
  if (idx >= 0) logs[idx] = logEntry; else logs.unshift(logEntry);
  store.set('backupLogs', logs.slice(0,500));
  emit('backup:completed', logEntry);
  emit('backup:progress', { jobId: job.id, percent: 100, status: logEntry.status });
  return logEntry;
}

function find7z() {
  const c = ['C:\\Program Files\\7-Zip\\7z.exe','C:\\Program Files (x86)\\7-Zip\\7z.exe'];
  return c.find(p => fs.existsSync(p)) || '7z';
}

function run7zip(job, outPath, files, ctrl, onFile) {
  return new Promise((resolve, reject) => {
    if (ctrl.signal.aborted) { reject(new Error('STOPPED')); return; }
    const lvl = { none:0, fast:1, normal:5, max:9 }[job.compression] ?? 5;
    const listFile = path.join(app.getPath('temp'), `bm_${Date.now()}.txt`);
    fs.writeFileSync(listFile, files.join('\n'), 'utf8');
    const proc = spawn(find7z(), ['a','-t7z',`-mx=${lvl}`,'-mmt=on',outPath,`@${listFile}`]);
    activeBackups[job.id].proc = proc;
    proc.stdout.on('data', d => { const m=d.toString().match(/Compressing\s+(.+)/); if(m) onFile(m[1].trim()); });
    ctrl.signal.addEventListener('abort', () => { proc.kill(); reject(new Error('STOPPED')); }, { once:true });
    proc.on('close', code => { try{fs.unlinkSync(listFile);}catch{} code===0?resolve():reject(new Error(`7-Zip codice ${code}`)); });
    proc.on('error', err => reject(new Error(`7-Zip non trovato (installa da 7-zip.org): ${err.message}`)));
  });
}

function emit(ch, d) { try { mainWindow?.webContents?.send(ch, d); } catch {} }

function collectFiles(p, out) {
  const s = fs.statSync(p);
  if (s.isFile()) { out.push(p); return; }
  for (const e of fs.readdirSync(p)) { try { collectFiles(path.join(p,e), out); } catch {} }
}

function compressionLevel(c) { return {none:0,fast:1,normal:6,max:9}[c]??6; }

function applyRetention(job) {
  try {
    const prefix = job.name.replace(/\s+/g,'_')+'_';
    const files = fs.readdirSync(job.destination).filter(f=>f.startsWith(prefix))
      .map(f=>({full:path.join(job.destination,f),m:fs.statSync(path.join(job.destination,f)).mtimeMs}))
      .sort((a,b)=>b.m-a.m);
    const keep=job.retention.keepCount??5;
    if(keep>0) files.slice(keep).forEach(x=>{try{fs.unlinkSync(x.full);}catch{}});
    const days=job.retention.keepDays??0;
    if(days>0){const cut=Date.now()-days*864e5;files.forEach(x=>{if(x.m<cut)try{fs.unlinkSync(x.full);}catch{}});}
  } catch {}
}

function sendNotification(title, body) {
  const s = store.get('settings', { notifications: true });
  if (!s.notifications || !Notification.isSupported()) return;
  try { new Notification({ title, body, icon: ICON }).show(); } catch {}
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// Like your Python script: check if a backup file for today already
// exists in the destination folder. Pattern: JobName_YYYY-MM-DD_*.ext
function todayBackupExists(job) {
  try {
    const prefix  = job.name.replace(/\s+/g, '_') + '_' + todayStr();
    const entries = fs.readdirSync(job.destination);
    return entries.some(f => f.startsWith(prefix));
  } catch {
    return false; // destination doesn't exist yet → no backup done
  }
}

function applySchedule(job) {
  if (scheduledJobs[job.id]) { scheduledJobs[job.id].cancel(); delete scheduledJobs[job.id]; }
  if (!job.schedule?.enabled || ['startup','daily-on-startup'].includes(job.schedule.type)) return;
  const s = job.schedule;
  let rule;
  if (s.type==='interval') {
    if (s.intervalUnit==='minutes') { rule=new schedule.RecurrenceRule(); rule.minute=new schedule.Range(0,59,parseInt(s.intervalValue)); }
    else if (s.intervalUnit==='hours') { rule=new schedule.RecurrenceRule(); rule.hour=new schedule.Range(0,23,parseInt(s.intervalValue)); }
    else { const[h,m]=(s.time||'02:00').split(':'); rule=`0 ${m} ${h} */${s.intervalValue} * *`; }
  } else {
    const[h,m]=(s.time||'02:00').split(':');
    rule=new schedule.RecurrenceRule(); rule.hour=parseInt(h); rule.minute=parseInt(m);
    if(s.type==='weekly') rule.dayOfWeek=parseInt(s.dayOfWeek??1);
    if(s.type==='monthly') rule.date=parseInt(s.dayOfMonth??1);
  }
  if (rule) scheduledJobs[job.id]=schedule.scheduleJob(rule,()=>runBackup(job));
}

// Called 1.5s after window ready-to-show so emit() reaches the renderer
function restoreScheduledJobs() {
  store.get('backupJobs', []).forEach(job => {
    if (!job.schedule?.enabled) return;
    if (job.schedule.type === 'startup') {
      runBackup(job);
    } else if (job.schedule.type === 'daily-on-startup') {
      if (!todayBackupExists(job)) {
        runBackup(job);
      } else {
        emit('backup:skipped', { jobId: job.id, jobName: job.name, reason: 'Backup già eseguito oggi' });
      }
    } else {
      applySchedule(job);
    }
  });
}
